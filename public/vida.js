// Ruas do centro, carros nas pistas e gente nas calçadas. Cada quarteirão tem sua volta, sempre virando à direita, então ninguém se cruza.
import * as T from 'three';
import { modelo, praia, solta, sorte } from './maquetes.js';
import { volta } from './volta.js';
const PI = Math.PI, X = [-4.5, -1.45, .45], Z = [-4.5, -1.2, 1.3, 4.5];
export const RUAS = [...X.map(x => [x, -4.5, x, 4.5]), [1.9, -4.5, 1.9, -1.2], ...Z.map(z => [-4.5, z, praia(z) - .5, z])];
const QUADRAS = [...[0, 1].flatMap(i => [0, 1, 2].map(j => [X[i], X[i + 1], Z[j], Z[j + 1]])), [.45, 1.9, -4.5, -1.2]];
// devolve o grupo e a função que anda com todos; perto(x, z) diz se um dado caiu ali
export function vida() {
  const tudo = new T.Group(), rnd = sorte(21), M = new T.Matrix4(), v = new T.Vector3(), Q = new T.Quaternion(), S = new T.Vector3(), UP = new T.Vector3(0, 1, 0), c = new T.Color();
  const cores = ['#D7352A', '#F4F4F0', '#2F78B7', '#F2B632', '#9FD6F5', '#AEB6BC', '#2C8F4A', '#E8734A'], C = [], B = [], G = [];
  QUADRAS.forEach((q, i) => { const p = volta(q, .085, .1), n = i === 6 ? 2 : 3, vel = .34 + rnd() * .12; for (let k = 0; k < n; k++) (k === 0 && [1, 3, 5].includes(i) ? B : C).push({ p, s: p.L * (k + rnd() * .35) / n, vel }); });
  QUADRAS.forEach(q => { const p = volta(q, .232, .1); for (let k = 0; k < 5; k++) { const l = rnd() < .5 ? -1 : 1; G.push({ p, s: rnd() * p.L, vel: l * (.06 + rnd() * .05), lado: l * .028 }); } });
  // parados no gramado, nas praças e na areia
  for (const [x, z, a] of [[1.1, 3.55, 2.9], [1.24, 3.6, 3.3], [2.25, 3.65, 3.7], [1.2, .95, 2.2], [1.32, 1.02, 2.6], [-1.02, .5, 1], [-.92, .58, -2.4], [.02, -.42, 4], [-3, -1.55, 3.1], [-2.86, -1.58, 3.3], [-3.1, 1.62, 0], [-.05, .62, 3.9]]) G.push({ x, z, a });
  for (const z of [-3.9, -3.3, -1.2, -.65, 1.42, 1.62, 3.4, 4.2]) G.push({ x: praia(z) - .16 - rnd() * .2, z, a: 1.2 + rnd() });
  const claro = l => new T.Color(l, l, l), pinta = l => x => l[x.n * 5 % l.length]; [C, B, G].forEach(l => l.forEach((x, n) => x.n = n));
  const pele = ['#8D5A3B', '#C68A5E', '#E3B08A', '#6B4028', '#A9704A'], roupas = ['#E8564A', '#FFFFFF', '#5FB0E8', '#FFCB2E', '#6CC28A', '#FF9F5A', '#F59AC0'], calcas = ['#5B7FA8', '#F2D9A6', '#8FA8BD', '#C99A6B'], H = G.filter((_, i) => i % 2), F = G.filter((_, i) => !(i % 2));
  const TIPOS = [['v_carro', C, [pinta(cores)]], ['v_onibus', B, [pinta(['#4FA3E0', '#FFFFFF', '#F2705E'])]], ['v_homem', H, [pinta(roupas), x => pele[x.n * 7 % 5], pinta(calcas)]], ['v_mulher', F, [pinta(roupas), x => pele[x.n * 7 % 5], pinta(calcas)]]];
  // o passo: pernas e braços balançam no próprio desenho; quem está parado tem passo zero
  const relogio = { value: 0 }, passo = roupa => m => { m.onBeforeCompile = s => { s.uniforms.relogio = relogio; s.vertexShader = 'uniform float relogio;attribute vec2 passo;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    float b = sin(relogio * 9. + passo.x) * passo.y * sign(position.x); if (abs(position.x) > .024 && position.y < .125 && position.y > ${roupa ? '.1' : '.06'}) transformed.z -= b * (.125 - position.y) * .75; ${roupa ? '' : 'else if (position.y < .08) transformed.z += b * (.08 - position.y) * .5;'}`); }; m.customProgramCacheKey = () => 'passo' + roupa; return m; };
  let grupo = null, lotes = []; const carrega = () => { const q0 = liga; Promise.all(TIPOS.map(([n]) => modelo(n, q0))).then(ms => {
    if ((q0 === 2) !== (liga === 2)) return; const g = new T.Group(), novos = [];
    ms.forEach(([gs, t], k) => { const [, l, tintas] = TIPOS[k], anda = k > 1; novos.push([l, gs.flatMap((geo, i) => { if (!geo) return [];
      let m = new T.MeshLambertMaterial({ map: t, color: claro(1.25) }); if (anda) { m = passo(!i)(m); geo.setAttribute('passo', new T.InstancedBufferAttribute(new Float32Array(l.flatMap(e => [e.n, e.p ? Math.sign(e.vel) || 1 : 0])), 2)); }
      const o = new T.InstancedMesh(geo, m, l.length); if (tintas[i]) l.forEach((x, j) => o.setColorAt(j, c.set(tintas[i](x)))); o.castShadow = i < tintas.length; o.frustumCulled = false; g.add(o); return [o]; })]); });
    if (grupo) { tudo.remove(grupo); solta(grupo); } grupo = g; lotes = novos; tudo.add(g); quantos(); arruma(0);
  }).catch(() => {}); };
  let t = 0, liga = -1, espera = 0, perto = () => false; const poe = (o, i, x, y, z, a, k, incl = 0) => { Q.setFromAxisAngle(UP, a); if (incl) Q.multiply(new T.Quaternion().setFromAxisAngle(v.set(0, 0, 1), incl)); M.compose(v.set(x, y, z), Q, S.setScalar(k)); for (const m of o) m.setMatrixAt(i, M); };
  const quantos = () => lotes.forEach(([l, o], k) => { if (k > 1) for (const m of o) m.count = liga === 2 ? l.length : Math.ceil(l.length / 2); });
  function arruma(dt, so = lotes) { // so: quais lotes mexer agora
    so.forEach(([l, o], k) => { k = lotes[k][0] === l ? k : k + 2; l.forEach((e, i) => {
      if (!e.p) return poe(o, i, e.x, .012, e.z, e.a + Math.sin(t * .4 + e.n) * .25, perto(e.x, e.z) ? 0 : 1.05); e.s += e.vel * dt; const [x, z, a] = e.p.em(e.s), some = perto(x, z);
      if (k < 2) return poe(o, i, x, .006, z, a, some ? 0 : .98); const f = t * 9 + e.n; poe(o, i, x + Math.cos(a) * e.lado, .012 + Math.abs(Math.cos(f)) * .004, z - Math.sin(a) * e.lado, a + (e.vel < 0 ? PI : 0), some ? 0 : 1.05, Math.sin(f) * .03); }); for (const m of o) m.instanceMatrix.needsUpdate = true; }); }
  return { tudo, nivel(q) { const troca = liga < 0 || (q === 2) !== (liga === 2); liga = q; if (troca) carrega(); else quantos(); },
    // Alta: todos andam. Média: só os carros. Baixa: ninguém. Quem está parado só confere de vez em quando se precisa sair de baixo dos dados
    anda(dt, p) { perto = p; if (liga === 2) { relogio.value = t += dt; return arruma(dt); } if (liga) arruma(dt, lotes.slice(0, 2)); espera += dt; if (dt && espera < .3) return; espera = 0; arruma(0, liga ? lotes.slice(2) : lotes); } };
}
