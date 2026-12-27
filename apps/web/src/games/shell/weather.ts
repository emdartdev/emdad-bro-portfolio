import * as THREE from 'three';
/** Rain or snow in a box that travels with the camera. */
export function rain(n: number, c = '#bcd4ff', o: { len?: number; speed?: number; wind?: number; alpha?: number } = {}): THREE.LineSegments {
  const p = new Float32Array(n * 6), e = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const x = Math.random() * 40, y = Math.random() * 24, z = Math.random() * 40; p.set([x, y, z, x, y, z], i * 6); e[i * 2 + 1] = 1; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('end', new THREE.BufferAttribute(e, 1));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, c: { value: new THREE.Color(c) }, o: { value: new THREE.Vector3() }, k: { value: new THREE.Vector4(o.len ?? 0.7, o.speed ?? 26, o.wind ?? 2, o.alpha ?? 0.4) } },
    vertexShader: 'attribute float end; uniform float t; uniform vec3 o; uniform vec4 k; varying float a; void main(){ vec3 v = position; v.y -= t * k.y; v.x += t * k.z; v = mod(v - o, vec3(40.0, 24.0, 40.0)) + o - vec3(20.0, 10.0, 20.0); v.y += end * k.x; v.x -= end * k.x * k.z / k.y; a = k.w * (1.0 - end); gl_Position = projectionMatrix * viewMatrix * vec4(v, 1.0); }', fragmentShader: 'uniform vec3 c; varying float a; void main(){ gl_FragColor = vec4(c, a); }' });
  const l = new THREE.LineSegments(g, m); l.frustumCulled = false; l.renderOrder = 9; l.onBeforeRender = (_r, _s, cam) => { m.uniforms['t']!.value = (performance.now() / 1000) % 1000; (m.uniforms['o']!.value as THREE.Vector3).setFromMatrixPosition(cam.matrixWorld); }; return l;
}
/** Water with moving light. */
export function water(w: number, d: number, deep = '#1d6f8a', light = '#7fd6d0', seg = 1): THREE.Mesh {
  const m = new THREE.ShaderMaterial({ transparent: true, uniforms: { t: { value: 0 }, a: { value: new THREE.Color(deep) }, b: { value: new THREE.Color(light) }, f: { value: new THREE.Color(deep) }, r: { value: 0.0022 } },
    vertexShader: 'varying vec3 w; varying float z; void main(){ vec4 p = modelMatrix * vec4(position, 1.0); w = p.xyz; vec4 v = viewMatrix * p; z = -v.z; gl_Position = projectionMatrix * v; }',
    fragmentShader: `uniform float t, r; uniform vec3 a, b, f; varying vec3 w; varying float z; float h(vec2 p){ return fract(sin(dot(p, vec2(12.9, 78.2))) * 43758.5); } float n(vec2 p){ vec2 i = floor(p), q = fract(p); q = q * q * (3.0 - 2.0 * q); return mix(mix(h(i), h(i + vec2(1, 0)), q.x), mix(h(i + vec2(0, 1)), h(i + 1.0), q.x), q.y); }
    void main(){ vec2 p = w.xz * 0.35; float k = n(p + vec2(t * 0.5, t * 0.3)) + 0.5 * n(p * 2.3 - vec2(t * 0.6, -t * 0.2)); vec3 v = normalize(cameraPosition - w); float g = pow(1.0 - max(v.y, 0.0), 3.0); vec3 c = mix(a, b, smoothstep(0.55, 1.25, k) * 0.5 + g * 0.45); c += smoothstep(1.16, 1.3, k) * 0.5; c = mix(c, f, 1.0 - exp(-z * r)); gl_FragColor = vec4(c, 0.93);
    #include <colorspace_fragment>
    }` });
  const o = new THREE.Mesh(new THREE.PlaneGeometry(w, d, seg, seg).rotateX(-Math.PI / 2), m); o.onBeforeRender = () => { m.uniforms['t']!.value = (performance.now() / 1000) % 1000; }; return o;
}
