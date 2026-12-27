import { Color, DoubleSide, Matrix4, ShaderMaterial, Texture, Vector2, Vector3, Vector4, type DepthTexture } from 'three';
import { CURVE, INSET } from '../os/core/input.ts';

const MAX = 3;
/** Shared by every projected surface, so one change lights the whole room. */
export const shared = {
  uOn: { value: [] as (Texture | null)[] }, uOff: { value: [] as (Texture | null)[] }, uDepth: { value: [] as (DepthTexture | null)[] },
  uVP: { value: [new Matrix4(), new Matrix4(), new Matrix4()] }, uHave: { value: new Vector3() }, uHaveOff: { value: new Vector3() },
  uW: { value: new Vector3(1, 0, 0) }, uLamp: { value: 1 }, uTime: { value: 0 }, uFan: { value: 0 }, uFanAngle: { value: 0 }, uNeon: { value: 1 },
};
const samplers = (n: string) => Array.from({ length: MAX }, (_, i) => `uniform sampler2D ${n}${i};`).join('\n');
const PROJECT = /* glsl */ `
${samplers('uOn')}
${samplers('uOff')}
${samplers('uDepth')}
uniform mat4 uVP[3]; uniform vec3 uHave, uHaveOff, uW; uniform float uLamp;
varying vec3 vPos;
float lin(float d) { float n = .1, f = 60.; return 2. * n * f / (f + n - (d * 2. - 1.) * (f - n)); }
vec4 view(sampler2D on, sampler2D off, sampler2D dep, mat4 vp, float hasOff, float want) {
  vec4 c = vp * vec4(vPos, 1.); vec2 uv = c.xy / c.w * .5 + .5; if (c.w <= 0.) return vec4(0.);
  vec2 e = min(uv, 1. - uv); float edge = smoothstep(0., .01, min(e.x, e.y)); if (edge <= 0.) return vec4(0.);
  float d = lin(texture2D(dep, uv).r), seen = 1. - smoothstep(.012, .035, (c.w - d) / max(c.w * .5, .6));
  vec3 a = texture2D(on, uv).rgb; if (uLamp < 1.) { vec3 b = hasOff > .5 ? texture2D(off, uv).rgb : a * vec3(.32, .4, .62); a = mix(b, a, uLamp); }
  return vec4(a, edge * (want * want * seen + .0006 * seen + .000002));
}
vec3 roomLight() {
  vec4 s = vec4(0.);
  ${[0, 1, 2].map((i) => `if (uHave[${i}] > .5) { vec4 q = view(uOn${i}, uOff${i}, uDepth${i}, uVP[${i}], uHaveOff[${i}], uW[${i}]); s += vec4(q.rgb * q.a, q.a); }`).join('\n  ')}
  return s.a > 0. ? s.rgb / s.a : vec3(.05, .07, .13);
}`;
const flat = () => ({
  ...Object.fromEntries([0, 1, 2].flatMap((i) => [[`uOn${i}`, { get value() { return shared.uOn.value[i] ?? null; } }], [`uOff${i}`, { get value() { return shared.uOff.value[i] ?? null; } }], [`uDepth${i}`, { get value() { return shared.uDepth.value[i] ?? null; } }]])),
  uVP: shared.uVP, uHave: shared.uHave, uHaveOff: shared.uHaveOff, uW: shared.uW, uLamp: shared.uLamp,
});
const VERT = /* glsl */ `varying vec3 vPos; varying vec2 vUv; void main() { vUv = uv; vec4 w = modelMatrix * vec4(position, 1.); vPos = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;

export const roomMaterial = () => new ShaderMaterial({
  side: DoubleSide, uniforms: { ...flat(), uFan: shared.uFan, uFanAngle: shared.uFanAngle },
  vertexShader: `varying vec3 vPos; void main() { vec4 w = modelMatrix * vec4(position, 1.); vPos = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: /* glsl */ `${PROJECT}
uniform float uFan, uFanAngle;
void main() {
  vec3 c = roomLight();
  if (uFan > 0. && vPos.z > -.02) { // slow blade shadow from a ceiling fan
    vec2 p = vec2(vPos.x + .5, (vPos.y - 2.75) * 1.7 - vPos.z * .5); float a = atan(p.y, p.x) * 3. + uFanAngle * 3.;
    c *= 1. - uFan * smoothstep(.45, .95, cos(a)) * smoothstep(3.4, .7, length(p));
  }
  gl_FragColor = vec4(c, 1.);
}` });

/** A photo in a frame: the picture multiplied by the light the render put on the blank frame. */
export const photoMaterial = () => new ShaderMaterial({
  side: DoubleSide, uniforms: { ...flat(), uPhoto: { value: null as Texture | null }, uCrop: { value: new Vector4(0, 0, 1, 1) }, uFill: { value: new Vector2(1, 1) }, uGain: { value: 1.16 } }, vertexShader: VERT,
  fragmentShader: /* glsl */ `${PROJECT}
varying vec2 vUv; uniform sampler2D uPhoto; uniform vec4 uCrop; uniform vec2 uFill; uniform float uGain;
void main() { vec2 q = (vUv - .5) * uFill + .5; q.y = 1. - q.y; vec2 uv = uCrop.xy + q * uCrop.zw; uv.y = 1. - uv.y; vec3 l = roomLight(); gl_FragColor = vec4(texture2D(uPhoto, uv).rgb * min(l * uGain, 1.12), 1.); }` });

export const crtMaterial = (map: Texture, size: Vector2) => new ShaderMaterial({
  uniforms: { uMap: { value: map }, uSize: { value: size }, uRow: { value: 3 }, uFlicker: { value: 1 }, uAspect: { value: 4 / 3 }, uTime: shared.uTime, uLamp: shared.uLamp }, vertexShader: VERT,
  fragmentShader: /* glsl */ `
varying vec2 vUv; varying vec3 vPos; uniform sampler2D uMap; uniform vec2 uSize; uniform float uRow, uFlicker, uTime, uLamp, uAspect;
vec2 curve(vec2 u) { vec2 p = u * 2. - 1.; return p * (${INSET.toFixed(3)} + ${CURVE.toFixed(3)} * p.yx * p.yx) * .5 + .5; }
float rounded(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
vec3 pic(vec2 u) { return texture2D(uMap, u, -.75).rgb; }
vec3 halo(vec2 u, float lod, float r) { vec2 d = vec2(r, r * uAspect); return (textureLod(uMap, u + d * vec2(1., .4), lod).rgb + textureLod(uMap, u + d * vec2(-.4, 1.), lod).rgb + textureLod(uMap, u - d * vec2(1., .4), lod).rgb + textureLod(uMap, u - d * vec2(-.4, 1.), lod).rgb) * .25; }
void main() {
  vec2 u = curve(vUv), off = (vUv - .5) * 1.2 / uSize; // colours drift apart towards the edge
  vec3 c = vec3(pic(u + off * vec2(1., 0.)).r, pic(u).g, pic(u - off * vec2(1., 0.)).b);
  c = max(c + (c - textureLod(uMap, u, 2.).rgb) * .16, 0.); // crisper letters
  vec3 near = halo(u, 3., .006), wide = halo(u, 5., .03); c = 1. - (1. - min(c, 1.)) * (1. - near * near * .10 - wide * wide * .13); // light spreading in the phosphor
  float lines = smoothstep(2., 3., uRow); c *= 1. - .10 * lines * (.5 + .5 * cos(u.y * uSize.y * 6.28318));
  c *= 1. - .015 * uFlicker * sin(uTime * 17.) * sin(uTime * 5.3);
  float edge = rounded((u - .5) * uSize, uSize * .5, 9.), soft = max(fwidth(edge), .35); // rounded picture, then the dark margin
  float on = 1. - smoothstep(-soft, soft, edge); c *= 1. - .20 * pow(length(vUv - .5) * 1.35, 4.);
  vec3 glass = vec3(.020, .026, .044) + wide * .10 * exp(-max(edge, 0.) * .12); c = mix(glass, c, on);
  // reflections on the curved glass: the window, the lamp and a pale rim
  vec2 p = vUv * 2. - 1.; vec2 w = (vUv - vec2(.19, .76)) * vec2(1., 1.2); w.x += w.y * .18 + p.y * p.y * .02; vec2 a = 1. - smoothstep(vec2(.085, .115), vec2(.105, .135), abs(w)), bar = smoothstep(vec2(.003), vec2(.009), abs(w));
  c += vec3(.62, .74, 1.) * .05 * a.x * a.y * bar.x * bar.y * (.55 + 1.6 * w.y + .45);
  c += vec3(1., .72, .42) * .05 * uLamp * exp(-dot((vUv - vec2(.93, .80)) * vec2(7., 6.), (vUv - vec2(.93, .80)) * vec2(7., 6.)));
  c += vec3(.55, .66, 1.) * .035 * smoothstep(.80, 1., max(abs(p.x), abs(p.y)));
  gl_FragColor = vec4(c, 1.);
}` });

export const rainMaterial = () => new ShaderMaterial({
  transparent: true, depthWrite: false, uniforms: { uTime: shared.uTime }, vertexShader: VERT,
  fragmentShader: /* glsl */ `
varying vec2 vUv; uniform float uTime; float h(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
void main() {
  float a = 0.; for (int i = 0; i < 3; i++) { float k = float(i), n = 60. + k * 34.; vec2 p = vUv; p.x += p.y * .035; float c = floor(p.x * n), r = h(vec2(c, k)); float y = fract(p.y * (1.3 + r) + uTime * (1.5 + r * .9 + k * .35) + r * 9.); float x = abs(fract(p.x * n) - .5); a += smoothstep(.16, .0, x) * smoothstep(.80, 1., y) * step(.45, r) * (.26 - k * .055); }
  vec2 g = vUv * vec2(26., 30.), id = floor(g); float r = h(id); vec2 q = fract(g) - .5 - (vec2(r, h(id + 7.)) - .5) * .5; float drop = smoothstep(.13 * r, .02, length(q * vec2(1.2, .9))) * step(.62, r); // drops on the glass
  gl_FragColor = vec4(vec3(.80, .87, 1.), a + drop * .30);
}` });
export const steamMaterial = () => new ShaderMaterial({
  transparent: true, depthWrite: false, uniforms: { uTime: shared.uTime, uLamp: shared.uLamp }, vertexShader: VERT,
  fragmentShader: /* glsl */ `
varying vec2 vUv; uniform float uTime, uLamp; float h(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + 1.), f.x), f.y); }
void main() { float y = vUv.y, x = vUv.x - .5 + (n(vec2(y * 3. - uTime * .7, 2.)) - .5) * .7 * y; float a = smoothstep(.2, 0., abs(x)) * smoothstep(0., .1, y) * smoothstep(1., .25, y) * n(vec2(x * 7., y * 4. - uTime * .9)); gl_FragColor = vec4(mix(vec3(.5, .6, .85), vec3(1., .88, .7), uLamp), a * .42); }` });
export const NIGHT = new Color('#0c1222');
