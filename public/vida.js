// Ruas do centro, carros nas pistas e gente nas calçadas. Cada quarteirão tem sua volta, sempre virando à direita, então ninguém se cruza.
import * as T from 'three';
import { forma, praia, sorte } from './maquetes.js';
import { volta } from './volta.js';
const PI = Math.PI, X = [-4.5, -1.45, .45], Z = [-4.5, -1.2, 1.3, 4.5];
export const RUAS = [...X.map(x => [x, -4.5, x, 4.5]), [1.9, -4.5, 1.9, -1.2], ...Z.map(z => [-4.5, z, praia(z) - .5, z])];
const QUADRAS = [...[0, 1].flatMap(i => [0, 1, 2].map(j => [X[i], X[i + 1], Z[j], Z[j + 1]])), [.45, 1.9, -4.5, -1.2]];
const perfil = (pts, l, bisel = 0) => new T.ExtrudeGeometry(new T.Shape(pts.map(p => new T.Vector2(...p))), { depth: l - 2 * bisel, bevelEnabled: !!bisel, bevelSize: bisel, bevelThickness: bisel, bevelSegments: 2 }).translate(0, 0, -l / 2 + bisel).rotateY(-PI / 2);
const caixa = (w, h, d) => new T.BoxGeometry(w, h, d), roda = r => new T.CylinderGeometry(r, r, .022, 14).rotateZ(PI / 2);
function carro() {
  const { poe, fecha } = forma(true), v = '#20303A';
  poe(perfil([[-.13, .03], [.128, .03], [.133, .062], [.075, .074], [.03, .112], [-.062, .114], [-.1, .078], [-.132, .074]], .118, .008), '#fff');
  poe(perfil([[.058, .078], [.026, .106], [-.013, .107], [-.013, .078]], .122), v); poe(perfil([[-.02, .078], [-.02, .107], [-.058, .107], [-.084, .078]], .122), v);
  poe(caixa(.092, .044, .004), v, 0, .096, .057, [-.87, 0, 0]); poe(caixa(.092, .044, .004), v, 0, .099, -.086, [.8, 0, 0]);
  for (const s of [-1, 1]) { for (const z of [-.08, .08]) { poe(roda(.03), '#17181A', s * .056, .03, z); poe(roda(.016), '#C9CDD2', s * .0585, .03, z); } poe(caixa(.026, .013, .006), '#FFF4C0', s * .04, .058, .138); poe(caixa(.026, .013, .006), '#B3140E', s * .04, .062, -.139); }
  poe(caixa(.05, .014, .005), '#333', 0, .042, .139); return fecha();
}
function onibus() {
  const { poe, fecha } = forma(true), v = '#20303A'; poe(perfil([[-.22, .03], [.22, .03], [.222, .1], [.205, .185], [-.215, .185], [-.222, .17]], .13, .008), '#fff'); poe(caixa(.134, .022, .43), '#F2B632', 0, .07, 0); poe(caixa(.09, .012, .14), '#DDE3E6', 0, .191, -.03);
  for (let i = 0; i < 6; i++) poe(caixa(.134, .056, .056), v, 0, .135, -.172 + i * .066); poe(caixa(.104, .075, .004), v, 0, .13, .214, [-.16, 0, 0]); poe(caixa(.1, .045, .004), v, 0, .14, -.221);
  for (const s of [-1, 1]) { for (const z of [-.135, .135]) { poe(roda(.034), '#17181A', s * .062, .034, z); poe(roda(.018), '#C9CDD2', s * .0645, .034, z); } poe(caixa(.024, .014, .006), '#FFF4C0', s * .045, .055, .224); poe(caixa(.022, .02, .006), '#B3140E', s * .045, .06, -.224); } return fecha();
}
function pessoa() { // três malhas, para trocar a cor da roupa, da pele e da calça
  const cil = (a, b, h, n = 5) => new T.CylinderGeometry(a, b, h, n), r = [0, 1, 2].map(() => forma(true));
  r[0].poe(cil(.021, .026, .068, 7), '#fff', 0, .118, 0, [0, 0, 0], [1, 1, .72]); r[0].poe(new T.SphereGeometry(.0215, 7, 3, 0, 7, 0, PI / 2), '#fff', 0, .151, 0, [0, 0, 0], [1, .5, .72]); for (const s of [-1, 1]) r[0].poe(cil(.0085, .0095, .034), '#fff', s * .029, .134, 0, [0, 0, s * .22]);
  r[1].poe(new T.SphereGeometry(.0215, 8, 6), '#fff', 0, .183, 0); r[1].poe(cil(.008, .009, .02), '#fff', 0, .16, 0); r[1].poe(new T.SphereGeometry(.023, 8, 4, 0, 7, 0, 1.7), '#4A3226', 0, .186, -.003); for (const s of [-1, 1]) r[1].poe(cil(.006, .0075, .04), '#fff', s * .036, .099, .004, [-.12, 0, s * .12]);
  for (const s of [-1, 1]) { r[2].poe(cil(.0115, .009, .074), '#fff', s * .0125, .05, s * .007, [s * .2, 0, 0]); r[2].poe(caixa(.015, .011, .028), '#4A3B34', s * .0125, .009, s * .012 + .004); } return r.map(x => x.fecha());
}
// devolve o grupo e a função que anda com todos; perto(x, z) diz se um dado caiu ali
export function vida() {
  const tudo = new T.Group(), rnd = sorte(21), M = new T.Matrix4(), v = new T.Vector3(), Q = new T.Quaternion(), S = new T.Vector3(), UP = new T.Vector3(0, 1, 0), c = new T.Color();
  const mt = new T.MeshPhongMaterial({ vertexColors: true, shininess: 70, specular: '#555555' }), mp = new T.MeshLambertMaterial({ vertexColors: true });
  const lote = (g, m, l, cor) => { const o = new T.InstancedMesh(g, m, l.length); l.forEach((x, i) => o.setColorAt(i, c.set(cor(x, i)))); o.castShadow = true; o.frustumCulled = false; tudo.add(o); return o; };
  const cores = ['#D7352A', '#F4F4F0', '#2F78B7', '#F2B632', '#2B2F36', '#AEB6BC', '#2C8F4A', '#E8734A'], C = [], B = [], G = [];
  QUADRAS.forEach((q, i) => { const p = volta(q, .085, .1), n = i === 6 ? 2 : 3, vel = .34 + rnd() * .12; for (let k = 0; k < n; k++) (k === 0 && [1, 3, 5].includes(i) ? B : C).push({ p, s: p.L * (k + rnd() * .35) / n, vel }); });
  QUADRAS.forEach(q => { const p = volta(q, .232, .1); for (let k = 0; k < 5; k++) { const l = rnd() < .5 ? -1 : 1; G.push({ p, s: rnd() * p.L, vel: l * (.06 + rnd() * .05), lado: l * .028 }); } });
  // parados no gramado, nas praças e na areia
  for (const [x, z, a] of [[1.1, 3.55, 2.9], [1.24, 3.6, 3.3], [2.25, 3.65, 3.7], [1.2, .95, 2.2], [1.32, 1.02, 2.6], [-1.02, .5, 1], [-.92, .58, -2.4], [.02, -.42, 4], [-3, -1.55, 3.1], [-2.86, -1.58, 3.3], [-3.1, 1.62, 0], [-.05, .62, 3.9]]) G.push({ x, z, a });
  for (const z of [-3.9, -3.3, -1.2, -.65, 1.42, 1.62, 3.4, 4.2]) G.push({ x: praia(z) - .16 - rnd() * .2, z, a: 1.2 + rnd() });
  const carros = lote(carro(), mt, C, (_, i) => cores[i * 5 % 8]), bus = lote(onibus(), mt, B, (_, i) => ['#2F78B7', '#F4F4F0', '#D7352A'][i]), pg = pessoa(), pele = ['#8D5A3B', '#C68A5E', '#E3B08A', '#6B4028', '#A9704A'];
  const gente = [lote(pg[0], mp, G, () => cores[rnd() * 8 | 0]), lote(pg[1], mp, G, () => pele[rnd() * 5 | 0]), lote(pg[2], mp, G, () => ['#2B3A55', '#5A4632', '#3F6E8C', '#D9D2C0', '#26282C'][rnd() * 5 | 0])];
  let t = 0, liga = 2; const poe = (o, i, x, y, z, a, k, incl = 0) => { Q.setFromAxisAngle(UP, a); if (incl) Q.multiply(new T.Quaternion().setFromAxisAngle(v.set(0, 0, 1), incl)); M.compose(v.set(x, y, z), Q, S.setScalar(k)); for (const m of [].concat(o)) m.setMatrixAt(i, M); };
  return { tudo, nivel(q) { liga = q; tudo.visible = q > 0; for (const o of gente) o.count = q === 2 ? G.length : G.length >> 1; }, anda(dt, perto) { if (!liga) return; t += dt;
    for (const [o, l] of [[carros, C], [bus, B]]) { l.forEach((e, i) => { e.s += e.vel * dt; const [x, z, a] = e.p.em(e.s); poe(o, i, x, .006, z, a, perto(x, z) ? 0 : 1.08); }); o.instanceMatrix.needsUpdate = true; }
    G.forEach((e, i) => { if (!e.p) return poe(gente, i, e.x, .012, e.z, e.a + Math.sin(t * .4 + i) * .25, perto(e.x, e.z) ? 0 : 1.12); e.s += e.vel * dt; const [x, z, a] = e.p.em(e.s), f = t * 9 + i; poe(gente, i, x + Math.cos(a) * e.lado, .014 + Math.abs(Math.sin(f)) * .006, z - Math.sin(a) * e.lado, a + (e.vel < 0 ? PI : 0), perto(x, z) ? 0 : 1.12, Math.sin(f) * .05); }); for (const o of gente) o.instanceMatrix.needsUpdate = true;
  } };
}
