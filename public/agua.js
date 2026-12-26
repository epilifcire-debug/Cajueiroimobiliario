// Rio e mar com ondas: a cor, o brilho e a espuma são calculados na placa de vídeo, sem textura para baixar.
import * as T from 'three';
import { praia } from './maquetes.js';
const comum = { t: { value: 0 }, noite: { value: 0 }, simples: { value: 0 }, neblina: { value: new T.Color('#2A9A9B') } };
const material = (escala, raio) => new T.ShaderMaterial({
  transparent: !raio, uniforms: { ...comum, escala: { value: escala }, raio: { value: raio } },
  vertexShader: `attribute float margem; varying vec2 p; varying float m, longe; uniform float t, raio;
void main(){ vec4 w = modelMatrix * vec4(position, 1.); p = w.xz; m = margem; if (raio < .5) w.y += .012 * sin(p.y * 2.2 + t * 1.1) * smoothstep(.1, .6, m); vec4 v = viewMatrix * w; longe = -v.z; gl_Position = projectionMatrix * v; }`,
  fragmentShader: `precision highp float; varying vec2 p; varying float m, longe; uniform float t, noite, escala, raio, simples; uniform vec3 neblina;
float h(vec2 i){ i = fract(i * vec2(.3183099, .3678794) + .1); i *= 17.; return fract(i.x * i.y * (i.x + i.y)); }
vec3 r(vec2 x){ vec2 i = floor(x), f = fract(x), u = f * f * (3. - 2. * f), d = 6. * f * (1. - f); float a = h(i), b = h(i + vec2(1, 0)), c = h(i + vec2(0, 1)), e = h(i + vec2(1, 1)); return vec3(a + (b - a) * u.x + (c - a) * u.y + (a - b - c + e) * u.x * u.y, d * (vec2(b - a, c - a) + (a - b - c + e) * u.yx)); }
void main(){
  float d = raio > .5 ? length(p) - raio : m; vec2 q = p * escala;
  if (simples > .5) { float s = sin(q.x * 3. + q.y * 2. + t * .8) * .5 + .5, b = d * escala - .1 - .05 * sin(t * .8 + p.y * 1.4); vec3 k = mix(vec3(.115, .56, .53), vec3(.012, .27, .37), smoothstep(0., 1.5, d * escala)) * (.94 + .1 * s); k = mix(k, vec3(.93, .97, .95), 1. - smoothstep(0., .08, abs(b))); k *= mix(vec3(1.), vec3(.2, .3, .5), noite); gl_FragColor = vec4(mix(k, neblina, smoothstep(raio > .5 ? 26. : 55., 80., longe)), raio > .5 ? 1. : smoothstep(-.02, .03, b));
#include <colorspace_fragment>
return; }
  vec3 a = r(q * 2.1 + vec2(t * .22, t * .13)), b = r(q * 4.7 - vec2(t * .31, -t * .2)), g = r(q * 1.1 + vec2(-t * .06, t * .1));
  vec2 inc = a.yz * .5 + b.yz * .35; vec3 n = normalize(vec3(-inc.x * .42, 1., -inc.y * .42)), v = normalize(cameraPosition - vec3(p.x, 0., p.y));
  float fundo = smoothstep(0., 1.5 / escala, d + g.x * .3); vec3 c = mix(vec3(.115, .56, .53), vec3(.012, .235, .33), fundo);
  c *= .82 + .36 * a.x; c = mix(c, vec3(.42, .75, .82), pow(1. - max(dot(n, v), 0.), 4.) * .55);
  c += vec3(1., .95, .8) * pow(max(dot(n, normalize(v + vec3(.4, .85, .45))), 0.), 160.) * .9;
  float e = d * escala, crista = sin(e * 7.5 + t * .95 + g.x * 5.); // cristas que andam para a areia
  float espuma = smoothstep(.8, 1., crista) * exp(-e * 1.5) * smoothstep(.3, .75, b.x) * .8;
  float vaivem = .1 + .06 * sin(t * .8 + p.y * 1.4 + p.x * .4) + .06 * (g.x - .5), beira = e - vaivem;
  espuma = max(espuma, (1. - smoothstep(.0, .075, abs(beira - .02))) * (.55 + .45 * b.x));
  c = mix(c, vec3(.93, .97, .95), clamp(espuma, 0., 1.) * (1. - smoothstep(30., 60., longe)));
  c *= mix(vec3(1.), vec3(.2, .3, .5), noite); c = mix(c, neblina, smoothstep(raio > .5 ? 26. : 55., 80., longe));
  gl_FragColor = vec4(c, raio > .5 ? 1. : smoothstep(-.02, .03, beira));
  #include <colorspace_fragment>
}` });
export function agua() {
  const g = new T.BufferGeometry(), P = [], D = [], I = [], X = 14, Z = 60;
  for (let j = 0; j <= Z; j++) { const z = -4.93 + 9.86 * j / Z, x0 = praia(z) - .2; for (let i = 0; i <= X; i++) { const x = x0 + (4.93 - x0) * i / X; P.push(x, .02, z); D.push(x - praia(z)); if (i < X && j < Z) { const a = j * (X + 1) + i; I.push(a, a + X + 1, a + 1, a + 1, a + X + 1, a + X + 2); } } }
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('margem', new T.Float32BufferAttribute(D, 1)); g.setIndex(I);
  const o = new T.CircleGeometry(90, 40).rotateX(-Math.PI / 2); o.setAttribute('margem', new T.Float32BufferAttribute(new Float32Array(o.attributes.position.count), 1));
  const rio = new T.Mesh(g, material(1, 0)), mar = new T.Mesh(o, material(.55, 13.75)), tudo = new T.Group(); mar.position.y = -1.1; tudo.add(rio, mar); return tudo;
}
export const correnteza = dt => comum.t.value += dt, aguaSimples = v => comum.simples.value = v ? 1 : 0, aguaNoite = (v, cor) => { comum.noite.value = v ? 1 : 0; comum.neblina.value.set(cor); };
