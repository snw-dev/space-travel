var __defProp = Object.defineProperty;
var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);
import * as THREE from "three";
const remap = (v, a, b, c, d) => c + (d - c) * (v - a) / (b - a);
const raw = (hex) => new THREE.Color().setHex(hex, THREE.LinearSRGBColorSpace);
const STAR_VERT = (
  /* glsl */
  `
attribute float corner;
attribute float colorMix;
varying vec2 vUv;
varying vec3 vColor;
uniform float globalOpacity;
uniform sampler2D noise;
uniform vec3 box;
uniform vec3 color1;
uniform vec3 color2;
uniform vec2 thickness;
uniform vec2 rayLength;
uniform vec2 stretch;
uniform float shakeSpeedFactor;
uniform float shakeStrengthFactor;
uniform float throttle;
uniform float distance;

float remap(float v, float a, float b, float c, float d) {
  return c + (d - c) * (v - a) / (b - a);
}

vec2 rotate(vec2 v, float a) {
  float s = sin(a);
  float c = cos(a);
  return mat2(c, -s, s, c) * v;
}

void main() {
  vUv = uv;
  vColor = mix(color1, color2, colorMix);

  // Stars wrap around inside the box as the distance travelled grows.
  vec3 pos = position;
  pos.z += distance;
  pos = mod(pos, box) - box / 2.0;
  pos.z -= box.z / 2.0;

  vec4 viewOrigin = modelViewMatrix * vec4(pos, 1.0);
  float depth = -viewOrigin.z;
  float sizeFactor = clamp(remap(depth, box.z, box.z * 0.925, 0.0, globalOpacity), 0.0, globalOpacity);
  float ray = mix(rayLength.x, rayLength.y, throttle);
  float stretchFactor = mix(stretch.x, stretch.y, throttle);

  // Stretch along the travel axis: corners 0/2 away from the camera, 1/3 towards it. (The
  // tunnel works in a frame where the camera is turned 180 degrees: its z and x are flipped.)
  float along = ray * stretchFactor * sizeFactor;
  pos.z += (corner == 0.0 || corner == 2.0) ? -along : along;
  vec4 viewPosition = modelViewMatrix * vec4(pos, 1.0);

  float size = 0.1 * sizeFactor;
  float verticalStretch = mix(size, mix(thickness.x, thickness.y, throttle), stretchFactor);
  float angle = atan(-viewOrigin.y, viewOrigin.x);
  vec2 c = vec2(corner == 1.0 || corner == 3.0 ? size : -size, corner >= 2.0 ? verticalStretch : -verticalStretch);
  viewPosition.xy += rotate(c, angle);

  // Camera shake grows with throttle.
  float shakeSpeed = shakeSpeedFactor * throttle;
  vec2 shake = vec2(
    texture2D(noise, vec2(distance * shakeSpeed, 0.0)).r,
    texture2D(noise, vec2(distance * shakeSpeed, 0.5)).r
  ) * 2.0 - 1.0;
  vec4 p = projectionMatrix * viewPosition;
  p.xy += shake * shakeStrengthFactor * throttle * p.w;
  gl_Position = p;
}
`
);
const STAR_FRAG = (
  /* glsl */
  `
varying vec2 vUv;
varying vec3 vColor;
uniform sampler2D map;
void main() {
  float t = texture2D(map, vUv).r;
  // Additive, white-hot cores.
  gl_FragColor = vec4(mix(vColor, vec3(1.0), t), min(1.0, t));
}
`
);
const NEBULA_VERT = (
  /* glsl */
  `
varying vec2 vUv1;
varying vec2 vUv2;
varying vec2 vUv3;
varying float vDepth;
uniform float throttle;
uniform vec4 offsetRepeatMin;
uniform vec4 offsetRepeatMax;
uniform float distance;
uniform float rotationDistance;

vec2 rotate(vec2 v, float a) {
  float s = sin(a);
  float c = cos(a);
  return mat2(c, -s, s, c) * v;
}

void main() {
  vec4 o = mix(offsetRepeatMin, offsetRepeatMax, throttle);
  vUv1 = uv * o.zw + o.xy * distance * 2.0;
  vUv2 = uv * o.zw * vec2(0.5, 1.0) + o.xy * distance * 0.5;
  vUv3 = uv * o.zw * vec2(2.0, 1.0) + o.xy * distance * 8.0;
  vec4 view = modelViewMatrix * vec4(position, 1.0);
  view.xy = rotate(view.xy, rotationDistance);
  vDepth = view.z;
  gl_Position = projectionMatrix * view;
}
`
);
const NEBULA_FRAG = (
  /* glsl */
  `
varying vec2 vUv1;
varying vec2 vUv2;
varying vec2 vUv3;
varying float vDepth;
uniform float throttle;
uniform vec3 colorMin;
uniform vec3 colorMax;
uniform vec2 opacity;
uniform float globalOpacity;
uniform sampler2D map;
uniform float fallOffDistance;
uniform float boost;

float linearTosRGB(float c) {
  if (c >= 1.0) return 1.0;
  float s1 = sqrt(c);
  float s2 = sqrt(s1);
  float s3 = sqrt(s2);
  return 0.662002687 * s1 + 0.684122060 * s2 - 0.323583601 * s3 - 0.0225411470 * c;
}

void main() {
  float a = texture2D(map, vUv1).r * texture2D(map, vUv2).r * texture2D(map, vUv3).r * 4.0;
  a = linearTosRGB(mix(opacity.x, opacity.y, throttle) * globalOpacity * a) * boost;
  a *= clamp(1.0 - vDepth / fallOffDistance, 0.0, 1.0);
  gl_FragColor = vec4(mix(colorMin, colorMax, throttle), a);
}
`
);
const NEBULAE = [
  {
    texture: "clouds1.jpg",
    color: 16711746,
    opacity: [0.05, 0.2],
    speed: [25e-4, 0.175],
    repeat: [
      [1, 1],
      [0.33, 1]
    ],
    fallOff: -8,
    rotation: [1, 30]
  },
  {
    texture: "noise3.jpg",
    color: 2513405,
    opacity: [0.05, 0.25],
    speed: [3e-3, 0.075],
    repeat: [
      [0.5, 1],
      [0.25, 1]
    ],
    fallOff: -6,
    rotation: [0.5, 25]
  },
  {
    texture: "noise3.jpg",
    color: 8716527,
    opacity: [0.02, 0.25],
    speed: [2e-3, 0.1125],
    repeat: [
      [0.75, 1],
      [0.35, 1]
    ],
    fallOff: -6,
    rotation: [1.09, 31]
  }
];
const STAR_COUNT = 1500;
const BOX = 40;
const STAR_SPEED = [0.5, 60];
function hornGeometry() {
  const seg = 32;
  const rows = [];
  for (let k = 0; k <= 12; k++)
    rows.push([4 - k * (8 / 12), 0.028 + k * ((1 - 0.028) / 12), 1 - k / 12]);
  rows.push([-5.778, 4.09, 0]);
  const pos = [];
  const uv = [];
  const index = [];
  rows.forEach(([y, r, u]) => {
    for (let i = 0; i <= seg; i++) {
      const a = -Math.PI / 2 + i / seg * Math.PI * 2;
      pos.push(Math.cos(a) * r, y, Math.sin(a) * r);
      uv.push(u, 1 - i / seg);
    }
  });
  for (let k = 0; k < rows.length - 1; k++) {
    for (let i = 0; i < seg; i++) {
      const a = k * (seg + 1) + i;
      const b = a + seg + 1;
      index.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  return g;
}
function starGeometry(rand) {
  const pos = new Float32Array(STAR_COUNT * 12);
  const uv = new Float32Array(STAR_COUNT * 8);
  const corner = new Float32Array(STAR_COUNT * 4);
  const mix = new Float32Array(STAR_COUNT * 4);
  const index = [];
  for (let i = 0; i < STAR_COUNT; i++) {
    const x = (rand() - 0.5) * BOX;
    const y = (rand() - 0.5) * BOX;
    const z = (rand() - 0.5) * BOX;
    for (let c = 0; c < 4; c++) pos.set([x, y, z], i * 12 + c * 3);
    uv.set([0, 1, 1, 1, 0, 0, 1, 0], i * 8);
    corner.set([0, 1, 2, 3], i * 4);
    mix.fill(rand(), i * 4, i * 4 + 4);
    const f = i * 4;
    index.push(f, f + 1, f + 2, f + 1, f + 3, f + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  g.setAttribute("corner", new THREE.BufferAttribute(corner, 1));
  g.setAttribute("colorMix", new THREE.BufferAttribute(mix, 1));
  g.setIndex(index);
  return g;
}

// ---- Bodies: suns, planets and moons that fly past (option `bodies`). ----
const BODY_VERT = /* glsl */ `
varying vec3 vN;
varying vec2 vUv;
void main() {
  vUv = uv;
  vN = normalize(normalMatrix * normal);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
const BODY_FRAG = /* glsl */ `
uniform sampler2D noise;
uniform vec3 c1;
uniform vec3 c2;
uniform vec3 rimColor;
uniform float kind; // 0 rocky, 1 banded, 2 sun
uniform sampler2D map;
uniform float useMap;
uniform float bands;
uniform float seed;
uniform float fade;
uniform float ambient;
varying vec3 vN;
varying vec2 vUv;
void main() {
  vec3 n = normalize(vN);
  float a = texture2D(noise, vUv * vec2(2.0, 1.0) + seed).r;
  float b = texture2D(noise, vUv * vec2(6.0, 3.0) - seed).r;
  vec3 col;
  if (useMap > 0.5) {
    col = texture2D(map, vUv).rgb;
  } else if (kind < 0.5) {
    col = mix(c1, c2, smoothstep(0.3, 0.7, a * 0.6 + b * 0.4));
  } else {
    col = mix(c1, c2, 0.5 + 0.5 * sin(vUv.y * bands + a * 4.0 + b));
  }
  float rim = pow(1.0 - max(n.z, 0.0), 3.0);
  if (kind > 1.5) {
    col = col * (1.3 + b * 0.4) + rimColor * rim;
  } else {
    float lit = max(dot(n, normalize(vec3(-0.6, 0.5, 0.6))), 0.0);
    col = col * (ambient + (1.0 - ambient) * lit) + rimColor * rim;
  }
  gl_FragColor = vec4(col, fade);
}`;
const RING_FRAG = /* glsl */ `
uniform vec3 c1;
uniform float fade;
uniform float thin; // 0 = broad Saturn-style rings, 1 = a few narrow rings (Uranus)
uniform sampler2D ringMap;
uniform float useRingMap;
uniform sampler2D noise;
varying vec2 vUv;
float band(float r, float a, float b, float soft) {
  return smoothstep(a - soft, a + soft, r) * (1.0 - smoothstep(b - soft, b + soft, r));
}
void main() {
  float r = length(vUv - 0.5) * 2.0;
  // Fine ringlets: the noise texture read along the radius only, so it streaks into circles.
  float fine = texture2D(noise, vec2(r * 3.0, 0.37)).r;
  float fine2 = texture2D(noise, vec2(r * 11.0, 0.71)).r;
  float detail = 0.65 + 0.35 * fine + 0.25 * (fine2 - 0.5);
  float a;
  vec3 col = c1;
  if (thin > 0.5) {
    a = band(r, 0.70, 0.72, 0.004) * 0.5 + band(r, 0.78, 0.795, 0.004) * 0.55
      + band(r, 0.86, 0.87, 0.003) * 0.45 + band(r, 0.94, 0.965, 0.004) * 0.85;
  } else {
    float cRing = band(r, 0.63, 0.71, 0.01) * 0.25;   // faint inner ring
    float bRing = band(r, 0.71, 0.845, 0.006) * 0.95; // bright main ring
    float aRing = band(r, 0.872, 0.975, 0.006) * 0.7; // outer ring
    float gap = 1.0 - band(r, 0.947, 0.953, 0.002);   // narrow gap in the outer ring
    a = (cRing + bRing + aRing) * gap;
    // Warmer and brighter in the main ring, cooler and dimmer inside.
    col = mix(c1 * vec3(0.8, 0.82, 0.9), c1 * vec3(1.08, 1.0, 0.9), smoothstep(0.66, 0.8, r));
  }
  if (useRingMap > 0.5) {
    // Real ring image: a strip from the inner edge (left) to the outer edge (right).
    vec4 t = texture2D(ringMap, vec2((r - 0.6) / 0.4, 0.5));
    col = t.rgb;
    a = t.a;
    detail = 1.0;
  }
  float alpha = clamp(a * detail, 0.0, 1.0) * fade;
  // Gaps write no depth, so the planet shows through them.
  if (alpha < 0.03) discard;
  gl_FragColor = vec4(col * detail, alpha);
}`;
const RING_VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
// Bodies start this far ahead (tiny, near the centre). The camera's far plane must reach it.
const BODY_FAR = 300;
// Flying bodies are drawn at this fraction of their catalogue size.
const FLY_SCALE = 0.6;
const pick = (list) => list[Math.floor(Math.random() * list.length)];
// Our solar system. Maps in textures/planets/: NASA public domain, plus Solar System Scope
// (CC BY 4.0, credit required) for the Sun, Venus, Saturn and its ring, Uranus and Neptune. Sizes are for looks, not to scale.
const SOLAR = [
  { name: "mercury", r: 0.5, map: "mercury.jpg", rim: 0xffffff, rimAmt: 0.15 },
  { name: "venus", r: 1.05, map: "venus.jpg", rim: 0xffe2a8, rimAmt: 0.7 },
  { name: "earth", r: 1.1, map: "earth.jpg", rim: 0x6fb6ff, rimAmt: 0.9 },
  { name: "moon", r: 0.45, map: "moon.jpg", rim: 0xffffff, rimAmt: 0.12 },
  { name: "mars", r: 0.75, map: "mars.jpg", rim: 0xff9a6a, rimAmt: 0.4 },
  { name: "jupiter", r: 2.6, map: "jupiter.jpg", rim: 0xffd9a8, rimAmt: 0.5 },
  { name: "saturn", r: 2.2, map: "saturn.jpg", rim: 0xffe6b0, rimAmt: 0.5, ring: 0xd8c39a, ringTilt: 0.47, ringMap: "saturn-ring.png" },
  { name: "uranus", r: 1.6, map: "uranus.jpg", rim: 0xc8ffff, rimAmt: 0.6, ring: 0x9fb7bd, ringTilt: 1.7, thinRings: true },
  { name: "neptune", r: 1.5, map: "neptune.jpg", rim: 0x6f9bff, rimAmt: 0.7 },
  { name: "pluto", r: 0.35, map: "pluto.jpg", rim: 0xffffff, rimAmt: 0.15 },
];
// The Sun: drawn in the shader (surface and corona).
const SUN = { name: "sun", r: 3.5, kind: 2, map: "sun.jpg", rim: 0xffb347, rimAmt: 1 };
const SOLAR_ORDER = [SUN, ...SOLAR];
// Made-up mode: invented planets and suns in other colours.
const FANTASY_PLANETS = [
  [0xc98a4b, 0xf1d3a1, 0xffd9a0],
  [0x2f6fd6, 0x9fd3ff, 0x7fc4ff],
  [0x7a3fb8, 0xe0a6ff, 0xc58cff],
  [0x2e8f6b, 0xb6f0c8, 0x9cf2d0],
  [0xb8442f, 0xf4a07a, 0xff9a7a],
];
const FANTASY_SUNS = [
  [0xff7a1a, 0xffe08a, 0xffb347],
  [0x6fa8ff, 0xffffff, 0x9cc8ff],
  [0xff3d2e, 0xffb070, 0xff6a4d],
];
function fantasyDef() {
  const roll = Math.random();
  if (roll < 0.15) {
    const [c1, c2, rim] = pick(FANTASY_SUNS);
    return { kind: 2, r: 2 + Math.random() * 2.5, c1, c2, rim, rimAmt: 1 };
  }
  if (roll < 0.6) {
    const [c1, c2, rim] = pick(FANTASY_PLANETS);
    return { kind: 1, r: 0.9 + Math.random() * 2.2, c1, c2, rim, rimAmt: 0.8, bands: 4 + Math.random() * 14,
      ring: Math.random() < 0.45 ? c2 : null, ringTilt: 0.3 + Math.random() * 0.5 };
  }
  const g = 0.35 + Math.random() * 0.25;
  const grey = (k) => new THREE.Color(g * k, g * k, g * k * 1.05).getHex();
  return { kind: 0, r: 0.25 + Math.random() * 0.6, c1: grey(0.55), c2: grey(1.6), rim: 0xffffff, rimAmt: 0.15 };
}
// System mode: orbit radii (world units) around the Sun; the Moon circles Earth.
// Real positions: JPL "Keplerian Elements for Approximate Positions of the Major Planets"
// (Standish, valid 1800-2050). Per planet: a [au], e, I, L, long. of perihelion, long. of node
// [deg], each followed by its rate per Julian century.
const ELEMENTS = {
  mercury: [0.38709927, 0.00000037, 0.20563593, 0.00001906, 7.00497902, -0.00594749, 252.2503235, 149472.67411175, 77.45779628, 0.16047689, 48.33076593, -0.12534081],
  venus: [0.72333566, 0.0000039, 0.00677672, -0.00004107, 3.39467605, -0.0007889, 181.9790995, 58517.81538729, 131.60246718, 0.00268329, 76.67984255, -0.27769418],
  earth: [1.00000261, 0.00000562, 0.01671123, -0.00004392, -0.00001531, -0.01294668, 100.46457166, 35999.37244981, 102.93768193, 0.32327364, 0, 0],
  mars: [1.52371034, 0.00001847, 0.0933941, 0.00007882, 1.84969142, -0.00813131, -4.55343205, 19140.30268499, -23.94362959, 0.44441088, 49.55953891, -0.29257343],
  jupiter: [5.202887, -0.00011607, 0.04838624, -0.00013253, 1.30439695, -0.00183714, 34.39644051, 3034.74612775, 14.72847983, 0.21252668, 100.47390909, 0.20469106],
  saturn: [9.53667594, -0.0012506, 0.05386179, -0.00050991, 2.48599187, 0.00193609, 49.95424423, 1222.49362201, 92.59887831, -0.41897216, 113.66242448, -0.28867794],
  uranus: [19.18916464, -0.00196176, 0.04725744, -0.00004397, 0.77263783, -0.00242939, 313.23810451, 428.48202785, 170.9542763, 0.40805281, 74.01692503, 0.04240589],
  neptune: [30.06992276, 0.00026291, 0.00859048, 0.00005105, 1.77004347, 0.00035372, -55.12002969, 218.45945325, 44.96476227, -0.32241464, 131.78422574, -0.00508664],
  pluto: [39.48211675, -0.00031596, 0.2488273, 0.0000517, 17.14001206, 0.00004818, 238.92903833, 145.20780515, 224.06891629, -0.04062942, 110.30393684, -0.01183482],
};
const RAD = Math.PI / 180;
const daysSinceJ2000 = (ms) => ms / 86400000 + 2440587.5 - 2451545;
/** Heliocentric ecliptic longitude [rad] and distance as a fraction of the mean distance. */
function heliocentric(name, ms) {
  const k = ELEMENTS[name];
  const T = daysSinceJ2000(ms) / 36525;
  const el = (i) => k[i] + k[i + 1] * T;
  const a = el(0), e = el(2), I = el(4) * RAD, L = el(6), peri = el(8), node = el(10);
  const M = ((((L - peri) % 360) + 540) % 360 - 180) * RAD;
  let E = M + e * Math.sin(M);
  for (let i = 0; i < 6; i++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
  const xp = a * (Math.cos(E) - e);
  const yp = a * Math.sqrt(1 - e * e) * Math.sin(E);
  const w = (peri - node) * RAD, O = node * RAD;
  const cw = Math.cos(w), sw = Math.sin(w), cO = Math.cos(O), sO = Math.sin(O), cI = Math.cos(I);
  const x = (cw * cO - sw * sO * cI) * xp + (-sw * cO - cw * sO * cI) * yp;
  const y = (cw * sO + sw * cO * cI) * xp + (-sw * sO + cw * cO * cI) * yp;
  return { lon: Math.atan2(y, x), r: Math.hypot(xp, yp) / a };
}
/** The Moon's geocentric ecliptic longitude [rad] (main terms; good to about a degree). */
function moonLongitude(ms) {
  const d = daysSinceJ2000(ms);
  const L = 218.316 + 13.176396 * d;
  const M = (134.963 + 13.064993 * d) * RAD;
  return (L + 6.289 * Math.sin(M)) * RAD;
}
// Sidereal rotation periods in hours (negative = turns backwards).
const SPIN_HOURS = { sun: 609.12, mercury: 1407.6, venus: -5832.5, earth: 23.93, moon: 655.7, mars: 24.62, jupiter: 9.93, saturn: 10.66, uranus: -17.24, neptune: 16.11, pluto: -153.3 };
// Display radii: real directions and eccentricity, distances squeezed so all fit on screen.
const ORBITS = { mercury: 3.4, venus: 4.6, earth: 6, mars: 7.6, jupiter: 10.5, saturn: 14.5, uranus: 18.5, neptune: 22.5, pluto: 26.5 };
// System mode draws bodies smaller than when they fly past, so neighbours never touch.
const SYSTEM_SCALE = { sun: 0.55, default: 0.42 };
/** Soft round glow that fades fully to nothing at the edge (no square corners). */
function glowTexture() {
  const size = 128;
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d");
  const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.25, "rgba(255,255,255,0.45)");
  grad.addColorStop(0.6, "rgba(255,255,255,0.08)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(c);
}
class Body {
  constructor(parent, noise, sprite, ringGeo, sphereGeo, getMap, nextDef, ambient) {
    this.nextDef = nextDef;
    this.getMap = getMap;
    this.root = new THREE.Group();
    this.uniforms = {
      noise: { value: noise },
      map: { value: null },
      useMap: { value: 0 },
      ambient, // shared by all bodies: how bright the night side is
      c1: { value: new THREE.Color() },
      c2: { value: new THREE.Color() },
      rimColor: { value: new THREE.Color() },
      kind: { value: 0 },
      bands: { value: 8 },
      seed: { value: 0 },
      fade: { value: 0 },
    };
    this.mat = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      vertexShader: BODY_VERT,
      fragmentShader: BODY_FRAG,
      transparent: true,
    });
    this.mesh = new THREE.Mesh(sphereGeo, this.mat);
    this.ringU = { c1: { value: new THREE.Color() }, fade: { value: 0 }, thin: { value: 0 }, noise: { value: noise }, ringMap: { value: null }, useRingMap: { value: 0 } };
    this.ringMat = new THREE.ShaderMaterial({
      uniforms: this.ringU,
      vertexShader: RING_VERT,
      fragmentShader: RING_FRAG,
      transparent: true,
      // Writes depth so the near side of the ring covers the planet and the far side hides behind it.
      side: THREE.DoubleSide,
    });
    this.ring = new THREE.Mesh(ringGeo, this.ringMat);
    // After the planet, so the planet hides the far side of the ring.
    this.ring.renderOrder = 1;
    this.glowMat = new THREE.SpriteMaterial({
      map: sprite,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      transparent: true,
    });
    this.glow = new THREE.Sprite(this.glowMat);
    this.root.add(this.glow, this.mesh, this.ring);
    parent.add(this.root);
  }
  /** New random body somewhere ahead. `z` lets the first batch start spread out. */
  /** Look and size from a catalogue entry. */
  setup(p, jitter = true, scale = 1) {
    const u = this.uniforms;
    this.def = p;
    u.seed.value = Math.random();
    u.useMap.value = 0;
    u.kind.value = p.kind ?? 1;
    u.bands.value = p.bands ?? 4 + Math.random() * 14;
    if (p.map) { u.map.value = this.getMap(p.map); u.useMap.value = 1; }
    if (p.c1 != null) { u.c1.value.setHex(p.c1); u.c2.value.setHex(p.c2); }
    u.rimColor.value.setHex(p.rim).multiplyScalar(p.rimAmt);
    this.glowMat.color.setHex(p.rim);
    const r = p.r * scale * (jitter ? 0.9 + Math.random() * 0.2 : 1);
    const ring = p.ring ?? null;
    const tilt = p.ringTilt ?? 0;
    const kind = u.kind.value;
    if (ring != null) this.ringU.c1.value.setHex(ring);
    this.ringU.thin.value = p.thinRings ? 1 : 0;
    this.ringU.useRingMap.value = p.ringMap ? 1 : 0;
    if (p.ringMap) this.ringU.ringMap.value = this.getMap(p.ringMap);
    this.mesh.scale.setScalar(r);
    this.glow.visible = kind === 2;
    this.glow.scale.setScalar(r * 5);
    this.ring.visible = ring != null;
    this.ring.scale.setScalar(r * 2.6);
    // Seen slightly from above: the near side of the ring crosses in front of the planet.
    this.ring.rotation.set(-(Math.PI / 2 - tilt) + (Math.random() - 0.5) * 0.3, 0, Math.random() * Math.PI);
    this.spin = (Math.random() - 0.5) * 0.4;
    this.radius = r;
  }
  /** New body somewhere ahead. `z` lets the first batch start spread out. */
  spawn(z = -BODY_FAR) {
    this.setup(this.nextDef(), true, FLY_SCALE);
    const r = this.radius;
    // Off to one side of the flight path, never straight at the camera.
    // Mostly to the left or right (screens are wide), only a little above or below.
    const side = Math.random() < 0.5 ? -1 : 1;
    const dist = r + 2.5 + Math.random() * 6.5;
    const lift = (Math.random() - 0.5) * 0.8; // about ±23 degrees from the horizontal
    this.root.position.set(side * Math.cos(lift) * dist, Math.sin(lift) * dist, z);
    this.radius = r;
    // Start invisible: otherwise the old body's fade shows the new one for a frame (flash).
    this.uniforms.fade.value = this.ringU.fade.value = this.glowMat.opacity = 0;
  }
  setFade(f) {
    this.uniforms.fade.value = f;
    this.ringU.fade.value = f;
    this.glowMat.opacity = f * 0.6;
  }
  /** Deck style: enter from the left at some depth and cross the window, like the stars. */
  spawnDeck() {
    this.setup(this.nextDef(), true, FLY_SCALE);
    const z = -(16 + Math.random() * 40);
    this.deckSpan = -z * 0.85 + this.radius * 3;
    this.root.position.set(-this.deckSpan, (Math.random() - 0.5) * -z * 0.45, z);
    // Same parallax rule as the deck stars, so the planet sits in the same space.
    this.deckSpeed = 1.5 + (189 + z) * 0.03;
    this.setFade(1);
  }
  updateDeck(dt, rate) {
    const p = this.root.position;
    p.x += this.deckSpeed * dt * rate;
    this.mesh.rotation.y += this.spin * dt;
    if (p.x > this.deckSpan) this.spawnDeck();
  }
  update(dt, move) {
    const p = this.root.position;
    // Faster when far away, so the long approach still only takes a few seconds.
    p.z += move * (1 - p.z / 40);
    this.mesh.rotation.y += this.spin * dt;
    // Fade in from the far distance, so nothing pops into view.
    const f = Math.min(1, Math.max(0, (BODY_FAR + p.z) / (BODY_FAR * 0.15)));
    this.uniforms.fade.value = f;
    this.ringU.fade.value = f;
    this.glowMat.opacity = f * 0.6;
    if (p.z > this.radius * 3 + 2) this.spawn();
  }
  dispose() {
    this.mat.dispose(); this.ringMat.dispose(); this.glowMat.dispose();
  }
}

// ---- Extra styles: "lightspeed" (streaks from a vanishing point) and "deck" (an observation
// window with stars drifting sideways at different depths). ----
const STYLE_DEPTH = 300; // how far ahead streaks start; inside a far plane of 400
const DOT_VERT = /* glsl */ `
attribute float size;
attribute float phase;
varying vec3 vColor;
varying float vTwinkle;
uniform float time;
void main() {
  vColor = color;
  vTwinkle = 0.75 + 0.25 * sin(time * (1.5 + phase * 2.0) + phase * 40.0);
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = clamp(size * 90.0 / -mv.z, 1.5, 16.0);
  gl_Position = projectionMatrix * mv;
}`;
const DOT_FRAG = /* glsl */ `
varying vec3 vColor;
varying float vTwinkle;
void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  if (d > 1.0) discard;
  float glow = exp(-d * d * 6.0) + 0.6 * exp(-d * d * 40.0);
  gl_FragColor = vec4(vColor * glow * vTwinkle, 1.0);
}`;
// Star colours by temperature: mostly white, some blue-white, a few warm.
function starColour() {
  const r = Math.random();
  if (r < 0.2) return [0.7, 0.8, 1];
  if (r < 0.32) return [1, 0.82, 0.62];
  return [1, 0.97, 0.92];
}
function dotField(count, place) {
  const pos = new Float32Array(count * 3), col = new Float32Array(count * 3);
  const size = new Float32Array(count), phase = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    pos.set(place(), i * 3);
    const c = starColour(), b = 0.35 + Math.random() * 0.65;
    col.set([c[0] * b, c[1] * b, c[2] * b], i * 3);
    size[i] = 0.6 + Math.random() ** 3 * 3;
    phase[i] = Math.random();
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geometry.setAttribute("color", new THREE.BufferAttribute(col, 3));
  geometry.setAttribute("size", new THREE.BufferAttribute(size, 1));
  geometry.setAttribute("phase", new THREE.BufferAttribute(phase, 1));
  const material = new THREE.ShaderMaterial({
    uniforms: { time: { value: 0 } },
    vertexShader: DOT_VERT,
    fragmentShader: DOT_FRAG,
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  return new THREE.Points(geometry, material);
}
/** Observation deck: a dense window of stars drifting right. Near stars are big soft discs that
 * cross fast; far ones are small, slow and dimmed by depth haze. */
const DECK_VERT = /* glsl */ `
attribute float size;
attribute float bright;
varying float vBright;
varying float vSoft;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  float depth = -mv.z;
  float px = clamp(size * 50.0 / max(depth, 0.5), 1.8, 18.0);
  gl_PointSize = px;
  // Depth haze: far stars fade towards the background.
  vBright = bright * 1.7 * exp(-depth * 0.006);
  // Big (near) stars get a softer edge, like they are slightly out of focus.
  vSoft = clamp((px - 6.0) / 12.0, 0.0, 1.0);
  gl_Position = projectionMatrix * mv;
}`;
const DECK_FRAG = /* glsl */ `
uniform vec3 tint;
varying float vBright;
varying float vSoft;
void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  if (d > 1.0) discard;
  float edge = mix(0.15, 0.85, vSoft);
  float disc = 1.0 - smoothstep(1.0 - edge, 1.0, d);
  float core = exp(-d * d * 8.0) * (1.0 - vSoft);
  gl_FragColor = vec4(tint * (disc * mix(1.0, 0.55, vSoft) + core) * vBright, 1.0);
}`;
function buildDeck() {
  const group = new THREE.Group();
  // The field covers more than the straight-ahead view, so turning with "follow pointer"
  // (up to about 14 degrees) never shows an empty edge. More stars keep the same density.
  // Sized for wide screens (up to about 21:9) turned fully in any direction.
  const count = (globalThis.innerWidth || 1024) <= 700 ? 13000 : 26000;
  const span = (z) => -z * 1.7; // half-width at that depth
  const tall = 0.95; // half-height, as a fraction of depth
  const pos = new Float32Array(count * 3), size = new Float32Array(count), bright = new Float32Array(count);
  const speed = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    // More stars far away than near (as in a real field of view): density grows with depth squared.
    const z = -(9 + 180 * Math.cbrt(Math.random()));
    pos.set([(Math.random() - 0.5) * 2 * span(z), (Math.random() - 0.5) * 2 * -z * tall, z], i * 3);
    size[i] = 1.6 + Math.random() * 5.5;
    bright[i] = 0.3 + Math.random() * 0.7;
    // Near stars drift faster across the glass than far ones.
    speed[i] = 1.5 + (189 + z) * 0.03 + Math.random() * 1.5;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geometry.setAttribute("size", new THREE.BufferAttribute(size, 1));
  geometry.setAttribute("bright", new THREE.BufferAttribute(bright, 1));
  const material = new THREE.ShaderMaterial({
    uniforms: { tint: { value: new THREE.Color(1, 0.98, 0.95) } },
    vertexShader: DECK_VERT,
    fragmentShader: DECK_FRAG,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const field = new THREE.Points(geometry, material);
  group.add(field);
  let time = 0;
  const update = (dt, rate) => {
    time += dt;
    for (let i = 0; i < count; i++) {
      const z = pos[i * 3 + 2];
      pos[i * 3] += speed[i] * dt * rate;
      if (pos[i * 3] > span(z)) {
        pos[i * 3] = -span(z);
        pos[i * 3 + 1] = (Math.random() - 0.5) * 2 * -z * tall;
      }
    }
    geometry.attributes.position.needsUpdate = true;
    // The ship rocks very gently.
    group.position.y = Math.sin(time * 0.12) * 1.2;
    group.rotation.z = Math.sin(time * 0.08) * 0.006;
  };
  return { group, update, dispose: () => { geometry.dispose(); material.dispose(); } };
}
/** Light speed: streaks that fan out from the centre, brightest at the head, fading to the tail. */
function buildLightspeed() {
  const group = new THREE.Group();
  const count = (globalThis.innerWidth || 1024) <= 700 ? 900 : 1600;
  const pos = new Float32Array(count * 6), col = new Float32Array(count * 6);
  const stars = [];
  // Keep a clear tunnel in the middle so streaks fan outwards instead of hitting the viewer.
  const spawn = (s, z) => {
    const ang = Math.random() * Math.PI * 2;
    const rad = 4 + Math.random() ** 0.7 * 70;
    s.x = Math.cos(ang) * rad;
    s.y = Math.sin(ang) * rad * 0.62;
    s.z = z;
  };
  for (let i = 0; i < count; i++) {
    const s = { v: 0.6 + Math.random() * 0.8 };
    spawn(s, -Math.random() * STYLE_DEPTH);
    stars.push(s);
    // Cool silver-blue threads, mostly dim, a few bright.
    const b = 0.22 + Math.random() ** 2 * 0.55;
    col.set([b * 0.72, b * 0.86, b], i * 6); // head
    col.set([0, 0, 0], i * 6 + 3); // tail fades out (additive: black adds nothing)
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geometry.setAttribute("color", new THREE.BufferAttribute(col, 3));
  const material = new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  group.add(new THREE.LineSegments(geometry, material));
  // Far, still pin-point stars behind the streaks.
  const pins = dotField(500, () => [(Math.random() - 0.5) * 300, (Math.random() - 0.5) * 180, -STYLE_DEPTH - Math.random() * 60]);
  group.add(pins);
  let time = 0;
  const update = (dt, rate) => {
    time += dt;
    pins.material.uniforms.time.value = time;
    for (let i = 0; i < count; i++) {
      const s = stars[i];
      const step = s.v * 60 * rate * dt;
      s.z += step;
      if (s.z > 0) spawn(s, -STYLE_DEPTH);
      // Tail length grows with speed and as the star nears the viewer.
      const near = 1 - -s.z / STYLE_DEPTH;
      const len = 0.3 + s.v * rate * rate * (1 + near * near * 22);
      pos.set([s.x, s.y, s.z, s.x, s.y, s.z - len], i * 6);
    }
    geometry.attributes.position.needsUpdate = true;
  };
  return { group, update, dispose: () => { geometry.dispose(); material.dispose(); pins.geometry.dispose(); pins.material.dispose(); } };
}

class SpaceTravel {
  /**
   * @param idleThrottle cruise speed, 0 (still) to 1 (warp)
   * @param textureBase folder holding the textures
   * @param options.follow steer the tunnel towards the mouse or finger (default false)
   * @param options.followAngle how far it can turn, in radians (default 0.25)
   * @param options.speed overall speed multiplier (default 1)
   * @param options.style "tunnel" (default), "lightspeed" or "deck"
   * @param options.sky realistic sky: real Milky Way star map, clouds toned down (default false)
   * @param options.bodies fly past suns, planets and moons (default false)
   * @param options.bodyCount how many at once (default 1)
   * @param options.timeScale system mode clock, simulated seconds per real second (default 1 = real time)
   * @param options.mode "random" (our solar system), "journey" (Sun outwards, in order), "system" (orbiting the Sun) or "madeup"
   */
  constructor(idleThrottle = 0, textureBase = "./textures/", options = {}) {
    /** Steer towards the pointer. Can be switched at any time. */
    this.follow = options.follow ?? false;
    this.followAngle = options.followAngle ?? 0.25;
    this.bodyCount = options.bodyCount ?? 1;
    /** Show the suns, planets and moons. Can be switched at any time. */
    this.showBodies = options.bodies ?? false;
    this.bodies = [];
    this.ambient = { value: 0.06 };
    /** "random" | "journey" | "system" | "madeup". Can be switched at any time. */
    this.mode = options.mode ?? "random";
    this.journey = 0;
    /** System mode clock: simulated seconds per real second (1 = real time). */
    this.timeScale = options.timeScale ?? 1;
    /** Realistic sky: a real star map (NASA Deep Star Maps 2020) behind faint clouds. */
    this.realSky = options.sky ?? false;
    /** "tunnel" (default), "lightspeed" or "deck". Can be switched at any time. */
    this.style = options.style ?? "tunnel";
    /** Overall speed multiplier (1 = normal). */
    this.speed = options.speed ?? 1;
    this.pointer = { x: 0, y: 0 };
    this.tunnelMeshes = [];
    this.onPointerMove = (e) => {
      this.pointer.x = (e.clientX / innerWidth) * 2 - 1;
      this.pointer.y = (e.clientY / innerHeight) * 2 - 1;
    };
    addEventListener("pointermove", this.onPointerMove, { passive: true });
    __publicField(this, "group", new THREE.Group());
    /** 0..1; eased towards `throttleTarget`. */
    __publicField(this, "throttle", 0);
    __publicField(this, "throttleTarget", 0);
    __publicField(this, "opacity", 0);
    __publicField(this, "starUniforms");
    __publicField(this, "nebulae", []);
    __publicField(this, "disposables", []);
    __publicField(this, "starMat");
    this.throttle = this.throttleTarget = idleThrottle;
    const loader = new THREE.TextureLoader();
    const tex = (file, repeat = false) => {
      const t = loader.load(textureBase + file);
      if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
      this.disposables.push(t);
      return t;
    };
    let seed = 1234567;
    const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const base = {
      depthTest: false,
      depthWrite: false,
      transparent: false,
      side: THREE.DoubleSide
    };
    const horn = hornGeometry();
    this.disposables.push(horn);
    const textures = /* @__PURE__ */ new Map();
    NEBULAE.forEach((n, i) => {
      const map = textures.get(n.texture) ?? tex(n.texture, true);
      textures.set(n.texture, map);
      const u = {
        globalOpacity: { value: 0 },
        map: { value: map },
        colorMin: { value: raw(n.color) },
        colorMax: { value: raw(n.color) },
        opacity: { value: new THREE.Vector2(...n.opacity) },
        offsetRepeatMin: { value: new THREE.Vector4(1, 0, ...n.repeat[0]) },
        offsetRepeatMax: { value: new THREE.Vector4(1, 0, ...n.repeat[1]) },
        fallOffDistance: { value: n.fallOff },
        throttle: { value: 0 },
        distance: { value: 0 },
        rotationDistance: { value: 0 },
        boost: { value: 1 }
      };
      const mat = new THREE.ShaderMaterial({
        ...base,
        vertexShader: NEBULA_VERT,
        fragmentShader: NEBULA_FRAG,
        uniforms: u,
        blending: THREE.CustomBlending,
        blendSrc: THREE.SrcAlphaFactor,
        blendDst: THREE.OneMinusSrcAlphaFactor
      });
      const mesh = new THREE.Mesh(horn, mat);
      mesh.rotation.set(Math.PI / 2, 0, -Math.PI, "YXZ");
      mesh.scale.set(2, 1, 2);
      mesh.position.z = -5;
      mesh.renderOrder = -10 + i;
      mesh.frustumCulled = false;
      this.group.add(mesh);
      this.tunnelMeshes.push(mesh);
      this.nebulae.push({ u, n });
      this.disposables.push(mat);
    });
    const stars = starGeometry(rand);
    this.starUniforms = {
      globalOpacity: { value: 0 },
      map: { value: tex("particle-sprite.png") },
      noise: { value: tex("noise.jpg", true) },
      box: { value: new THREE.Vector3(BOX, BOX, BOX) },
      color1: { value: raw(3172607) },
      color2: { value: raw(15945620) },
      thickness: { value: new THREE.Vector2(0.035, 0.06) },
      rayLength: { value: new THREE.Vector2(0.1, 2.5) },
      stretch: { value: new THREE.Vector2(0, 1.5) },
      shakeSpeedFactor: { value: 1e-3 },
      shakeStrengthFactor: { value: 35e-4 },
      throttle: { value: 0 },
      distance: { value: 0 }
    };
    const starMat = this.starMat = new THREE.ShaderMaterial({
      ...base,
      vertexShader: STAR_VERT,
      fragmentShader: STAR_FRAG,
      uniforms: this.starUniforms,
      blending: THREE.CustomBlending,
      blendSrc: THREE.SrcAlphaFactor,
      blendDst: THREE.OneFactor
    });
    const starMesh = new THREE.Mesh(stars, starMat);
    starMesh.frustumCulled = false;
    starMesh.renderOrder = -5;
    this.group.add(starMesh);
    this.tunnelMeshes.push(starMesh);
    // Bodies fly in their own group, drawn after the tunnel; built on first use.
    // Realistic sky: a sphere around the camera, drawn first and never depth-tested, so its
    // small radius still reads as infinitely far. Loaded only when switched on.
    this.makeSky = () => {
      const map = tex("sky.jpg");
      map.colorSpace = THREE.SRGBColorSpace;
      const geo = new THREE.SphereGeometry(50, 64, 32);
      this.disposables.push(geo);
      // Dimmed: real night sky, not a poster.
      const mat = new THREE.MeshBasicMaterial({ map, color: 0x6a6a6a, side: THREE.BackSide, depthTest: false, depthWrite: false });
      this.disposables.push(mat);
      const sky = new THREE.Mesh(geo, mat);
      sky.renderOrder = -20;
      // Tilt so the Milky Way crosses the view at an angle.
      sky.rotation.set(0.5, Math.PI, 0.35);
      this.group.add(sky);
      return sky;
    };
    this.bodyGroup = new THREE.Group();
    this.group.add(this.bodyGroup);
    const maps = new Map();
    this.getMap = (file) => {
      if (!maps.has(file)) maps.set(file, tex("planets/" + file));
      return maps.get(file);
    };
    this.bodyTex = { noise: tex("noise.jpg", true), sprite: glowTexture() };
    this.disposables.push(this.bodyTex.sprite);
    this.disposables.push(stars, starMat);
  }
  syncStyle(dt, t) {
    if (this.style !== this.builtStyle) {
      this.styleField?.dispose();
      this.styleField?.group.removeFromParent();
      this.styleField = null;
      this.builtStyle = this.style;
      const build = { lightspeed: buildLightspeed, deck: buildDeck }[this.style];
      if (build) {
        this.styleField = build();
        this.group.add(this.styleField.group);
      }
      // The tunnel (clouds and stretched stars) only shows in the tunnel style.
      for (const m of this.tunnelMeshes) m.visible = !this.styleField;
    }
    // Cruise (0.4) gives a steady pace; holding to warp runs about three times faster.
    this.styleField?.update(dt, this.speed * (0.25 + 1.9 * t));
  }
  nextDef() {
    if (this.mode === "madeup") return fantasyDef();
    if (this.mode === "journey") return SOLAR_ORDER[this.journey++ % SOLAR_ORDER.length];
    return Math.random() < 0.12 ? SUN : pick(SOLAR);
  }
  clearBodies() {
    this.bodies.forEach((b) => { b.root.removeFromParent(); b.dispose(); });
    this.bodies = [];
  }
  syncBodies() {
    // Flying bodies move differently in the deck style, so a style change rebuilds them.
    const deck = this.style === "deck" && this.mode !== "system";
    const want = this.showBodies ? this.mode + (deck ? ":deck" : "") : null;
    if (want === this.builtMode) return;
    this.clearBodies();
    this.builtMode = want;
    if (!want) return;
    this.sphereGeo ??= new THREE.SphereGeometry(1, 48, 32);
    this.ringGeo ??= new THREE.RingGeometry(0.6, 1, 256, 1);
    const make = () => {
      const b = new Body(this.bodyGroup, this.bodyTex.noise, this.bodyTex.sprite, this.ringGeo, this.sphereGeo, this.getMap, () => this.nextDef(), this.ambient);
      this.bodies.push(b);
      return b;
    };
    if (want === "system") {
      this.simTime = Date.now();
      // The whole system ahead: the Sun in the middle, planets on a tilted plane.
      for (const p of SOLAR_ORDER) {
        const b = make();
        b.setup(p, false, SYSTEM_SCALE[p.name] ?? SYSTEM_SCALE.default);
        b.orbit = p.name === "sun" ? 0 : p.name === "moon" ? 0.75 : ORBITS[p.name];
        b.mesh.rotation.y = Math.random() * Math.PI * 2;
        b.setFade(1);
      }
      return;
    }
    this.journey = 0;
    for (let i = 0; i < this.bodyCount; i++) {
      if (deck) make().spawnDeck();
      else make().spawn(-BODY_FAR * ((i + 1) / this.bodyCount));
    }
  }
  /** The date shown in system mode (moves at `timeScale`). */
  get date() {
    return new Date(this.simTime ?? Date.now());
  }
  updateSystem(dt) {
    // Simulated time: 1 = real time, 86400 = a day per second, ...
    // Real time follows the actual clock (also after running fast); faster rates run ahead.
    if (this.timeScale === 1) this.simTime = Date.now();
    else this.simTime += dt * 1000 * this.timeScale;
    const ms = this.simTime;
    const centre = new THREE.Vector3(0, -3, -42);
    const tilt = 0.45;
    // Ecliptic longitude -> screen: anticlockwise seen from above (north), like the real thing.
    const place = (pos, around, lon, dist) => {
      const x = Math.cos(lon) * dist;
      const z = -Math.sin(lon) * dist;
      pos.set(around.x + x, around.y - z * Math.sin(tilt), around.z + z * Math.cos(tilt));
    };
    let earth = centre;
    for (const b of this.bodies) {
      const name = b.def.name;
      b.mesh.rotation.y += (dt * this.timeScale * Math.PI * 2) / (SPIN_HOURS[name] * 3600);
      if (name === "sun") b.root.position.copy(centre);
      else if (name === "moon") place(b.root.position, earth, moonLongitude(ms), b.orbit);
      else {
        const h = heliocentric(name, ms);
        place(b.root.position, centre, h.lon, b.orbit * h.r);
        if (name === "earth") earth = b.root.position;
      }
    }
  }

  update(dt) {
    const ease = (f) => 1 - Math.pow(1 - f, dt * 60);
    // Follow: ease the tunnel towards the pointer, or back to centre when off.
    const a = this.follow ? this.followAngle : 0;
    const r = this.group.rotation;
    r.y += (-this.pointer.x * a - r.y) * ease(0.04);
    r.x += (-this.pointer.y * a - r.x) * ease(0.04);
    this.throttle += (this.throttleTarget - this.throttle) * ease(0.035);
    this.opacity += (1 - this.opacity) * ease(0.016);
    const t = this.throttle;
    this.syncBodies();
    this.syncStyle(dt, t);
    // Sky on/off; clouds fade to a faint haze over the real sky.
    if (this.realSky && !this.sky) this.sky = this.makeSky();
    if (this.sky) {
      this.sky.visible = this.realSky;
      this.sky.rotation.y += dt * 0.004 * this.speed * (1 + t * 6);
    }
    for (const { u } of this.nebulae) u.boost.value = this.realSky ? 0.22 : 1;
    if (this.builtMode === "system") this.updateSystem(dt);
    else {
      const move = dt * this.speed * (1.5 + 55 * t * t);
      const deckRate = this.speed * (0.25 + 1.9 * t);
      for (const b of this.bodies) {
        if (this.builtMode.endsWith(":deck")) b.updateDeck(dt, deckRate);
        else b.update(dt, move);
      }
    }
    const s = this.starUniforms;
    s.throttle.value = t;
    s.globalOpacity.value = this.opacity;
    s.distance.value += dt * this.speed * remap(t, 0, 1, ...STAR_SPEED);
    for (const { u, n } of this.nebulae) {
      u.throttle.value = t;
      u.globalOpacity.value = this.opacity;
      u.distance.value += dt * this.speed * remap(t, 0, 1, ...n.speed);
      u.rotationDistance.value += THREE.MathUtils.degToRad(dt * remap(t, 0, 1, ...n.rotation));
    }
  }
  dispose() {
    this.clearBodies();
    this.sphereGeo?.dispose();
    this.ringGeo?.dispose();
    removeEventListener("pointermove", this.onPointerMove);
    this.group.removeFromParent();
    this.disposables.forEach((d) => d.dispose());
  }
}
export {
  SpaceTravel
};
