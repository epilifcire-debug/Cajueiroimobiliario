// Miniaturas do centro do tabuleiro. Tudo vira uma malha só com cor por vértice, para ter detalhe sem pesar no celular.
import * as T from 'three';
export const praia = z => { const v = (z + 6.65) / 13.3; let a = 0, b = 1; for (let i = 0; i < 20; i++) { const t = (a + b) / 2, y = 3 * (1 - t) ** 2 * t * .3 + 3 * (1 - t) * t * t * .52 + t ** 3; y < v ? a = t : b = t; } const t = a; return ((1 - t) ** 3 * .87 + 3 * (1 - t) ** 2 * t * .65 + 3 * (1 - t) * t * t * .83 + t ** 3 * .67) * 13.3 - 6.65; }; // x da beira d'água, a mesma curva de pintaTabuleiro
export const sorte = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const caixa = (w, h, d) => new T.BoxGeometry(w, h, d), cil = (a, b, h, n = 10) => new T.CylinderGeometry(a, b, h, n), bola = (r, a = 10, b = 8) => new T.SphereGeometry(r, a, b);
const prisma = (w, h, d) => new T.ExtrudeGeometry(new T.Shape([[-w / 2, 0], [w / 2, 0], [0, h]].map(p => new T.Vector2(...p))), { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2);
const ogiva = (w, h, d = .02) => { const s = new T.Shape(), r = w / 2; s.moveTo(-r, 0); s.lineTo(r, 0); s.lineTo(r, h * .62); s.quadraticCurveTo(r * .9, h * .86, 0, h); s.quadraticCurveTo(-r * .9, h * .86, -r, h * .62); return new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 5 }); };
const janela = (w, h, d = .02) => { const s = new T.Shape(), r = w / 2; s.moveTo(-r, 0); s.lineTo(r, 0); s.lineTo(r, h - r); s.absarc(0, h - r, r, 0, Math.PI); return new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 6 }); };

const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer;
// malha compactada dos modelos do Tripo: posição, normal, índice e textura (u) ou cor por ponto (c)
export function lerMalha(d) {
  const g = new T.BufferGeometry(), quatro = v => new T.InterleavedBufferAttribute(new T.InterleavedBuffer(v, 4), 3, 0, true);
  g.setAttribute('position', quatro(new Int16Array(bytes(d.p)))); g.setAttribute('normal', quatro(new Int8Array(bytes(d.n))));
  if (d.c) g.setAttribute('color', quatro(new Uint8Array(bytes(d.c)))); else g.setAttribute('uv', new T.BufferAttribute(new Uint16Array(bytes(d.u)), 2, true));
  g.setIndex(new T.BufferAttribute(new Uint16Array(bytes(d.i)), 1)); return g;
}

// junta peças simples numa malha com cor por ponto. claro: sem o escurecido junto do chão
export function forma(claro) {
  const P = [], N = [], K = [], base = new T.Matrix4(), M = new T.Matrix4(), n3 = new T.Matrix3(), v = new T.Vector3(), c = new T.Color(), um = new T.Vector3(1, 1, 1), E = new T.Euler(), Q = new T.Quaternion(), S = new T.Vector3();
  const lugar = (x, z, r = 0, s = 1) => base.compose(new T.Vector3(x, 0, z), Q.setFromEuler(E.set(0, r, 0)), um.clone().multiplyScalar(s));
  const poe = (g, cor, x = 0, y = 0, z = 0, r = [0, 0, 0], s = [1, 1, 1]) => {
    M.compose(v.set(x, y, z), Q.setFromEuler(E.set(...r)), S.set(...s)).premultiply(base); n3.getNormalMatrix(M); const f = g.index ? g.toNonIndexed() : g, p = f.attributes.position, n = f.attributes.normal; c.set(cor);
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(M); P.push(v.x, v.y, v.z); const e = claro ? 1 : .74 + .26 * Math.min(1, Math.max(0, v.y) / .4); K.push(c.r * e, c.g * e, c.b * e); v.fromBufferAttribute(n, i).applyMatrix3(n3).normalize(); N.push(v.x, v.y, v.z); }
  };
  const fecha = () => { const g = new T.BufferGeometry(); [['position', P], ['normal', N], ['color', K]].forEach(([n, l]) => g.setAttribute(n, new T.Float32BufferAttribute(l, 3))); return g; };
  return { poe, lugar, fecha, base, pontos: () => P.length / 3 };
}
const CAJ = [-.5, .05]; // onde fica o cajueiro
const PE = [-.006, .225]; // pé do tronco no modelo do coqueiro, que nasce fora do meio

export function maquetes(nv = 2) {
  const { poe, lugar, fecha, base, pontos } = forma(), M = new T.Matrix4(), v = new T.Vector3(), c = new T.Color(), E = new T.Euler(), Q = new T.Quaternion(), S = new T.Vector3(), rnd = sorte(7), PI = Math.PI, arv = [], palmas = [], partes = {};
  const parte = (n, ...l) => { partes[n] = [pontos(), ...l]; lugar(...l); }; // guarda onde começa cada miniatura, para fotografar uma por vez

  // Arcos da Orla: quatro arcos colados, os do meio mais altos
  parte('arcos', 1.8, 2.93, .3, 1); poe(cil(1.12, 1.16, .05, 40), '#EBDDBE', 0, .025, 0); poe(cil(.98, .98, .012, 40), '#D9C49A', 0, .056, 0);
  [[-.63, 1], [-.21, 1.5], [.21, 1.42], [.63, .95]].forEach(([x, h], i) => { const s = new T.Shape(), r = .21, f = .115; s.moveTo(-r, 0); s.lineTo(-r, h - r); s.absarc(0, h - r, r, PI, 0, true); s.lineTo(r, 0); s.lineTo(f, 0); s.lineTo(f, h - r); s.absarc(0, h - r, f, 0, PI); s.lineTo(-f, 0); s.closePath();
    poe(new T.ExtrudeGeometry(s, { depth: .15, bevelEnabled: true, bevelSize: .012, bevelThickness: .012, bevelSegments: 1, curveSegments: 14 }), i % 2 ? '#8A7BB0' : '#7C6DA3', x, .05, -.075); });
  const letreiro = base.clone().multiply(new T.Matrix4().makeTranslation(0, .19, .62));

  // Catedral Metropolitana: duas torres com agulha, frontão e janelas em ogiva
  const cal = '#F2F0EA', som = '#DAD8D2', tel = '#6A625C', azj = '#5E7F98', mad = '#5B4636';
  parte('catedral', -2.95, -2.88, .5, 1.1); poe(caixa(1.5, .07, 2), '#CFC3AC', 0, .035, -.1); poe(caixa(1.1, .05, .3), '#DDD2BC', 0, .09, .86);
  poe(caixa(.8, .9, 1.35), cal, 0, .5, -.3); poe(prisma(.94, .42, 1.42), tel, 0, .95, -.3); for (const s of [-1, 1]) { poe(caixa(.26, .52, 1.3), cal, s * .5, .32, -.3); poe(caixa(.32, .05, 1.36), tel, s * .5, .6, -.3, [0, 0, -s * .3]); for (let i = 0; i < 5; i++) { poe(ogiva(.1, .26), azj, s * .62, .18, -.82 + i * .26, [0, s * PI / 2, 0]); poe(caixa(.05, .5, .05), som, s * .64, .3, -.95 + i * .26); } }
  poe(caixa(.62, 1.02, .16), cal, 0, .56, .46); poe(prisma(.66, .34, .16), cal, 0, 1.07, .46); poe(caixa(.66, .035, .19), som, 0, 1.06, .46); poe(caixa(.03, .2, .03), '#8C6A3A', 0, 1.5, .46); poe(caixa(.11, .03, .03), '#8C6A3A', 0, 1.53, .46);
  [-.19, 0, .19].forEach((x, i) => { poe(ogiva(.14, i === 1 ? .38 : .32), mad, x, .07, .54); poe(ogiva(.09, .24), azj, x, .68, .54); }); poe(cil(.06, .06, .03, 14), azj, 0, 1.2, .54, [PI / 2, 0, 0]);
  for (const s of [-1, 1]) { const x = s * .45; poe(caixa(.33, 1.36, .33), cal, x, .72, .44); for (const y of [.52, .94, 1.38]) poe(caixa(.38, .045, .38), som, x, y, .44); poe(ogiva(.13, .3), mad, x, .07, .6); poe(ogiva(.11, .26), azj, x, .58, .6); poe(ogiva(.07, .28), mad, x - .055, 1.01, .6); poe(ogiva(.07, .28), mad, x + .055, 1.01, .6); poe(ogiva(.11, .28), mad, x + s * .155, 1.01, .44, [0, s * PI / 2, 0]);
    poe(cil(.005, .19, .82, 8), tel, x, 1.81, .44); for (const a of [-1, 1]) for (const b of [-1, 1]) poe(cil(.002, .035, .16, 4), cal, x + a * .15, 1.48, .44 + b * .15); poe(bola(.02, 6, 5), '#C9A24A', x, 2.23, .44); poe(caixa(.014, .12, .014), '#8C6A3A', x, 2.3, .44); poe(caixa(.06, .014, .014), '#8C6A3A', x, 2.31, .44); }

  // Ponte do Imperador: portal de duas colunas com estátuas, avançando para dentro do rio
  parte('ponte', praia(-2.35) - .75, -2.35, PI / 2); poe(caixa(.8, .1, 2), '#D9CBAE', 0, .09, .7); for (let i = 0; i < 9; i++) poe(caixa(.5, .012, .07), i % 2 ? '#4A4640' : '#F0EADB', 0, .146, -.15 + i * .21); for (const s of [-1, 1]) { poe(caixa(.06, .2, 1.86), cal, s * .38, .22, .76); poe(caixa(.09, .035, 1.9), som, s * .38, .33, .76); for (let i = 0; i < 4; i++) poe(cil(.05, .06, .2, 8), '#A89C86', s * .3, .03, .2 + i * .45);
    poe(caixa(.24, .16, .24), som, s * .36, .2, -.22); poe(cil(.075, .09, .66, 12), cal, s * .36, .6, -.22); poe(cil(.085, .085, .03, 12), som, s * .36, .5, -.22); poe(caixa(.21, .07, .21), som, s * .36, .95, -.22); poe(caixa(.17, .08, .17), cal, s * .36, 1.02, -.22);
    poe(cil(.03, .055, .2, 8), cal, s * .36, 1.15, -.22); poe(bola(.036, 8, 6), cal, s * .36, 1.29, -.22); poe(cil(.012, .014, .16, 5), cal, s * .36 + .05, 1.29, -.22, [0, 0, -.6]); for (const t of [-1, 1]) { poe(new T.TorusGeometry(.055, .009, 5, 12, 5), '#3A3A3A', s * .36 + t * .17, .96, -.22); poe(bola(.022, 6, 5), '#FFE9A8', s * .36 + t * .17, .96, -.22); } }

  // Museu da Gente Sergipana: casarão de dois andares, platibanda e janelas altas
  const cre = '#F1E6C4', fri = '#9DB7C6', ven = '#7F9AAB';
  parte('museu', -3, 2.8, .34, 1); poe(caixa(2.3, .05, 1.2), '#CDBFA2', 0, .025, .05); poe(caixa(2.02, .86, .76), cre, 0, .47, -.05); poe(caixa(1.9, .02, .64), '#B5482B', 0, .97, -.05);
  for (const [x, w] of [[-.88, .3], [0, .56], [.88, .3]]) { poe(caixa(w, .92, .82), cre, x, .5, -.03); poe(caixa(w + .05, .04, .87), fri, x, .92, -.03); poe(caixa(w, .14, .8), cre, x, 1.01, -.03); for (const s of [-1, 1]) { poe(cil(.012, .03, .05, 8), fri, x + s * (w / 2 - .04), 1.11, .33); poe(bola(.028, 8, 6), cre, x + s * (w / 2 - .04), 1.15, .33); } }
  poe(caixa(2.08, .035, .82), fri, 0, .5, -.05); poe(caixa(2.08, .04, .82), fri, 0, .9, -.05); poe(caixa(2.04, .08, .03), cre, 0, 1.0, .32); for (let i = 0; i < 21; i++) poe(caixa(.02, .06, .034), fri, -.95 + i * .095, .955, .325);
  [-.88, -.62, -.42, -.18, 0, .18, .42, .62, .88].forEach((x, i) => { const z = [0, 3, 4, 5, 8].includes(i) ? .38 : .33; poe(caixa(.115, .29, .01), cal, x, .7, z + .005); poe([0, 4, 8].includes(i) ? janela(.09, .27) : caixa(.085, .25, .02), ven, x, [0, 4, 8].includes(i) ? .565 : .7, z + ([0, 4, 8].includes(i) ? 0 : .006)); if (i === 4) poe(janela(.14, .36, .03), mad, 0, .05, z); else { poe(caixa(.115, .27, .01), cal, x, .27, z + .005); poe(caixa(.085, .23, .02), ven, x, .27, z + .006); } });
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) for (const y of [.27, .7]) poe(caixa(.02, .23, .085), ven, s * 1.035, y, -.27 + i * .22); poe(caixa(.4, .05, .2), '#DDD2BC', 0, .06, .47);

  // o caranguejo gigante da Passarela
  const garra = (R, r, w) => { const g = new T.TorusGeometry(R, 1, 8, 12, w), p = g.attributes.position, o = new T.Vector3(); for (let i = 0; i < p.count; i++) { const k = i % 13 / 12, a = k * w; o.set(Math.cos(a) * R, Math.sin(a) * R, 0); v.fromBufferAttribute(p, i).sub(o).multiplyScalar(r * (1 - k * .92)).add(o); p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); return g; }; // pinça que afina até a ponta
  const ver = '#D7352A', esc = '#A8231F', ama = '#F2CB3E';
  parte('caranguejo', praia(.1) - 1.08, .1, .75, .9); poe(cil(.98, 1.02, .05, 36), '#4FAE95', 0, .025, 0); poe(bola(.42, 24, 14), ver, 0, .4, -.05, [.12, 0, 0], [1.25, .55, .92]); poe(bola(.4, 20, 10), '#F0C9A0', 0, .33, 0, [.1, 0, 0], [1.18, .42, .9]);
  for (const s of [-1, 1]) { poe(cil(.022, .028, .2, 8), esc, s * .15, .66, .22, [.25, 0, 0]); poe(bola(.06, 10, 8), '#FFF6DC', s * .15, .77, .25); poe(bola(.032, 8, 6), '#1E1712', s * .15, .775, .296);
    for (let i = 0; i < 4; i++) { const z = -.36 + i * .17, a = (i - 1.7) * .28; poe(cil(.034, .046, .42, 7), ver, s * .66, .46, z + a * .3, [a, 0, -s * 1.02]); poe(cil(.036, .012, .54, 7), esc, s * .92, .31, z + a * .52, [-a * .5, 0, s * .28]); }
    const g = s > 0 ? 1.2 : .95; poe(cil(.06, .08, .36, 8), ver, s * .5, .36, .32, [1.2, 0, -s * .7]); poe(bola(.16, 16, 12), ver, s * .5, .27, .58, [0, -s * .35, 0], [1.05 * g, .75 * g, 1.2 * g]);
    for (const [r, u, w] of [[.085, 0, 2.3], [.06, 1, 1.9]]) poe(garra(.17 * g, r * g, w), u ? '#F7DE7A' : ama, s * (.5 - .02 * g), .28, .64 + .06 * g, [PI / 2, 0, 0], [s * (u ? -1 : 1), 1, 1.2]); }
  poe(new T.TorusGeometry(.12, .012, 5, 12, 2.4), esc, 0, .4, .345, [0, 0, .37 + PI], [1, .5, 1]);

  // coqueiros: tronco com anéis e folhas com franja, que caem para os lados
  const coqueiro = (x, z, h, r) => {
    lugar(x, z, r); let px = 0; for (let i = 0; i < 9; i++) { const q = h / 9, d = .006 + i * .009, w = .034 - i * .0016; poe(cil(w * .86, w * 1.12, q * 1.06, 9), i % 2 ? '#A88C68' : '#94785A', px + d / 2, q * (i + .5), 0, [0, 0, -d / q]); px += d; }
    poe(bola(.045, 9, 7), '#7FA64A', px, h, 0, [0, 0, 0], [1, 1.3, 1]);
    for (let i = 0; i < 15; i++) { // três andares de folhas, as de baixo mais caídas
      const andar = i % 3, a = i * 2.4 + r, sobe = [.95, .5, .05][andar], c1 = .5 + (i * 7 % 5) * .035, pts = [], L = 9, em = k => [c1 * k * (1 - .12 * k), (sobe * k - (sobe + .95) * k * k * .82) * c1 + .03];
      for (let j = 0; j < L; j++) { const k = j / L, k2 = (j + 1) / L, [x0, y0] = em(k), [x1, y1] = em(k2), w = .15 * Math.sin(PI * (.1 + k * .82)) + .015; for (const s of [-1, 1]) pts.push(x0, y0, 0, x1, y1, 0, x1 + .05, y1 - w * .42, s * w); }
      const f = new T.BufferGeometry(); f.setAttribute('position', new T.Float32BufferAttribute(pts, 3)); f.computeVertexNormals(); poe(f, ['#6DB24A', '#4E9C40', '#3B8439'][andar], px, h + .02, 0, [0, a, 0]);
    }
    for (let i = 0; i < 5; i++) poe(bola(.03, 8, 6), i % 2 ? '#8FA63C' : '#A8762E', px + Math.cos(i * 1.26) * .055, h - .035 - i % 2 * .02, Math.sin(i * 1.26) * .055, [0, 0, 0], [1, 1.2, 1]);
  };
  partes.coqueiro = [pontos(), praia(-3.5) - .42, -3.5]; for (const [z, d, h] of [[-3.5, .42, 1.1], [-3.1, .85, .85], [-1.45, .28, 1.05], [1.4, .26, 1], [4.3, .12, .8]]) { const l = [praia(z) - d, z, h, rnd() * 6]; palmas.push(l); coqueiro(...l); }

  // casario colonial: telhado de telha, cimalha, porta em arco, janelas com folhas de madeira e, em alguns, sacada
  const tons = ['#E8734A', '#F2C14E', '#5FA9C4', '#86BE66', '#DB8199', '#F4EBD5', '#B99AD6', '#4FB0A5'], br = '#FFF9EC', folhas = ['#2F6B4F', '#2F5E86', '#7A3B2A', '#3C7A74'];
  const casa = (x, z, r, i) => {
    lugar(x, z, r, .97); const alta = i % 3 === 1, h = alta ? .43 : .27, w = .345, d = .38, f = d / 2, t = tons[i * 5 % 8], fl = folhas[i % 4], jan = (jx, y, a = .1) => { poe(caixa(.072, a + .022, .014), br, jx, y, f); poe(caixa(.05, a, .02), '#2C4654', jx, y, f); poe(caixa(.004, a, .024), br, jx, y, f); for (const s of [-1, 1]) poe(caixa(.026, a, .01), fl, jx + s * .047, y, f + .008, [0, -s * .35, 0]); poe(caixa(.082, .01, .026), br, jx, y - a / 2 - .012, f + .006); };
    poe(caixa(w, h, d), t, 0, h / 2, 0); poe(caixa(w + .012, .035, d + .012), '#9C8F80', 0, .017, 0); for (const s of [-1, 1]) poe(caixa(.024, h, .024), br, s * (w / 2 - .01), h / 2, f - .008); poe(caixa(w + .03, .022, d + .04), br, 0, h - .008, 0); poe(caixa(w + .014, .012, d + .02), br, 0, h - .034, 0);
    poe(janela(.092, .178, .012), br, 0, .012, f); poe(janela(.07, .16, .018), fl, 0, .012, f); poe(caixa(.004, .11, .022), t, 0, .07, f + .012); jan(-.112, .125); jan(.112, .125);
    if (alta) { poe(caixa(w + .014, .014, d + .016), br, 0, .225, 0); for (const jx of [-.105, 0, .105]) jan(jx, .32, .11); poe(caixa(.3, .012, .06), '#CFC4B0', 0, .245, f + .03); poe(caixa(.3, .006, .006), '#2B2B2B', 0, .3, f + .057); for (let k = 0; k < 9; k++) poe(caixa(.004, .055, .004), '#2B2B2B', -.148 + k * .037, .275, f + .057); }
    const c1 = .235, inc = Math.atan2(.12, d / 2 + .035); poe(prisma(d + .06, .125, w + .02).rotateY(PI / 2), '#A8452A', 0, h, 0); // telhas
    for (const s of [-1, 1]) for (let k = 0; k < 9; k++) poe(cil(.017, .017, c1, 5), k % 2 ? '#C9603A' : '#BA5230', -w / 2 + .007 + k * (w - .014) / 8, h + .064, s * (d / 4 + .012), [PI / 2 + s * inc, 0, 0], [1, 1, .7]); poe(cil(.018, .018, w + .03, 7), '#D9774C', 0, h + .125, 0, [0, 0, PI / 2]);
  };
  partes.casa = [pontos(), -1.45 + .56, -4.5 + .54, PI]; let nc = 0; const fila = (b, lados) => { const [x0, x1, z0, z1] = b, p = .375, a = .54; for (const l of lados) { const hz = l === 'n' || l === 's', ini = hz ? x0 + .56 : z0 + .93, fim = hz ? x1 - .5 : z1 - .87; for (let u = ini; u < fim; u += p) hz ? casa(u, l === 'n' ? z0 + a : z1 - a, l === 'n' ? PI : 0, nc++) : casa(l === 'o' ? x0 + a : x1 - a, u, l === 'o' ? -PI / 2 : PI / 2, nc++); } };
  fila([-1.45, .45, -4.5, -1.2], 'nsol'); fila([-1.45, .45, 1.3, 4.5], 'nsol'); fila([-4.5, -1.45, -1.2, 1.3], 'nsol'); fila([.45, 1.9, -4.5, -1.2], 'nso');
  partes.fim = [pontos()];
  // coqueirinhos dos quarteirões: [x, z, altura]
  arv.push([-.5, -3.3, .5], [-.5, -2.85, .6], [-.5, -2.4, .5], [-.5, 2.45, .55], [-.5, 2.95, .6], [-.5, 3.4, .5], [-3.5, .05, .75], [-2.95, .2, .6], [-2.5, -.1, .7], [1.5, -3.35, .55], [1.45, -2.85, .65], [1.5, -2.3, .5], [2.3, -3.9, .6], [2.75, -3.75, .5], [2.35, -3.3, .55], [-1.85, -4.1, .5], [-4.1, -1.65, .5], [-1.85, 4.05, .55], [-2.3, 4.12, .5], [-4.1, 4.1, .55], [-3.6, 4.15, .45], [-4.1, 1.7, .5], [-1.85, 1.7, .5], [.85, -.75, .6], [.85, .85, .55], [.85, 1.7, .5], [.85, 4.1, .55], [-1.1, -.75, .45], [.1, .9, .45], [-1.1, .85, .5], [.12, -.8, .4]);

  arv.forEach(([x, z, h], i) => palmas.push([x, z, h * 1.3, i * 2.4]));

  const g = fecha();
  const tudo = new T.Group(); tudo.userData.partes = partes; const cidade = new T.Mesh(g, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })); cidade.castShadow = cidade.receiveShadow = true; tudo.add(cidade); 
  // cada miniatura tem duas malhas: a detalhada, só na qualidade Alta, e a leve (_b)
  const prontas = {}, malha = n => fetch(`/m/marco_${n}${nv === 2 ? '' : '_b'}.json`).then(r => { if (!r.ok) throw r.status; return r.json(); }).then(d => lerMalha(d[0]));
  tudo.userData.nivel = q => { const troca = (q === 2) !== (nv === 2); nv = q; g.setDrawRange(0, q ? Infinity : partes.casa[0]); if (prontas.coqueiro) prontas.coqueiro.count = q ? palmas.length : 20;
    if (troca) for (const [n, o] of Object.entries(prontas)) malha(n).then(m => { if (nv !== q) return; o.geometry.dispose(); o.geometry = m; }).catch(() => {}); };

  // letreiro "Eu amo Aracaju" na frente dos Arcos
  const lc = document.createElement('canvas'), lx = lc.getContext('2d'); lc.width = 1024; lc.height = 192; lx.font = '190px "Lilita One",sans-serif'; const txt = [...'EU♥ARACAJU'], tl = txt.map(u => lx.measureText(u).width), kx = 1010 / tl.reduce((a, b) => a + b); lx.scale(kx, 1); lx.lineWidth = 10; lx.strokeStyle = '#FFF7E3'; let ox = 7 / kx;
  txt.forEach((u, i) => { lx.fillStyle = ['#2F78B7', '#F2B632', '#D2272F', '#C04A9A', '#2C8F4A', '#8E6BB8', '#E8734A', '#F2B632', '#2F9BB0', '#2F78B7'][i]; lx.strokeText(u, ox, 162); lx.fillText(u, ox, 162); ox += tl[i]; });
  const lt = new T.CanvasTexture(lc); lt.colorSpace = T.SRGBColorSpace; const placa = new T.Mesh(new T.PlaneGeometry(1.5, .28), new T.MeshLambertMaterial({ map: lt, alphaTest: .5, side: T.DoubleSide })); placa.applyMatrix4(letreiro); placa.castShadow = true; tudo.add(placa);

  // miniaturas do Tripo: [altura, brilho, para a frente, para baixo]; a frente de todas olha para +x. Quando chega, a feita por código encolhe e some; se falhar, ela fica
  for (const [n, [alt, luz, dz = 0, dy = 0]] of Object.entries({ catedral: [2.5, 1.6], museu: [1.18, 1.35], arcos: [1.59, 1.1], ponte: [1.4, 1.35, .685, -.07], caranguejo: [.8, 1.05], coqueiro: [.7, 1.25] })) { const q0 = nv; Promise.all([malha(n), new T.TextureLoader().loadAsync(`/m/marco_${n}.webp`)]).then(([geo, t]) => {
    t.colorSpace = T.SRGBColorSpace; t.flipY = false; t.anisotropy = 8; const [ini, x, z, r] = partes[n], k = Object.keys(partes), fim = partes[k[k.indexOf(n) + 1]][0], ehPal = n === 'coqueiro', mat = new T.MeshLambertMaterial({ map: t, color: new T.Color(luz, luz, luz * 1.03), side: ehPal ? T.DoubleSide : T.FrontSide });
    const o = ehPal ? new T.InstancedMesh(geo, mat, palmas.length) : new T.Mesh(geo, mat); if (ehPal) palmas.forEach(([x, z, h, r], i) => { M.compose(v.set(x, -.01, z), Q.setFromEuler(E.set(0, r - PI / 2, 0)), S.setScalar(2.26 * alt * h)).multiply(new T.Matrix4().makeTranslation(-PE[0] / 2, 0, -PE[1] / 2)); o.setMatrixAt(i, M); }); else { o.scale.setScalar(2 * alt); o.position.set(x + Math.sin(r) * dz, dy, z + Math.cos(r) * dz); o.rotation.y = r - PI / 2; }
    o.castShadow = o.receiveShadow = true; o.frustumCulled = !ehPal; prontas[n] = o; if (ehPal) o.count = nv ? palmas.length : 20; tudo.add(o); if (n === 'arcos') placa.visible = false; const p = g.attributes.position; p.array.fill(0, ini * 3, fim * 3); p.needsUpdate = true;
    if ((q0 === 2) !== (nv === 2)) malha(n).then(m => { o.geometry = m; }).catch(() => {}); // mudou a qualidade enquanto baixava
  }).catch(() => {}); }

  // árvore do Eric (Tripo): o cajueiro do centro, com os cajus pendurados
  fetch('/m/arvore_g.json').then(r => { if (!r.ok) throw r.status; return r.json(); }).then(d => { const gr = lerMalha(d[0]);
    const mt = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), caj = new T.Mesh(gr, mt), al = 3.3; caj.scale.setScalar(2 * al); caj.position.set(CAJ[0], -.03, CAJ[1]);
    const perfil = [[0, 0], [.05, .004], [.088, .05], [.09, .1], [.074, .17], [.055, .23], [.03, .262], [0, .268]].map(p => new T.Vector2(...p)), NC = 30, cj = new T.InstancedMesh(new T.LatheGeometry(perfil, 14).rotateX(PI), new T.MeshPhongMaterial({ shininess: 60, specular: '#7A5030' }), NC), cs = new T.InstancedMesh(new T.TorusGeometry(.036, .026, 7, 10, 3.3), new T.MeshPhongMaterial({ color: '#7D7355', shininess: 20 }), NC);
    // cada caju pende de uma folha da borda, espalhados em volta da copa
    const p = gr.attributes.position, pend = []; for (let i = 0; i < NC; i++) { const a = i * 2.4, alt = .3 + (i * 7 % 10) * .05; let m = -9, w = 0; for (let j = 0; j < p.count; j += 3) { const y = p.getY(j) * 2; if (Math.abs(y - alt) > .035) continue; const n = p.getX(j) * Math.cos(a) + p.getZ(j) * Math.sin(a); if (n > m) { m = n; w = j; } } pend.push(w); }
    pend.forEach((w, i) => { v.set(p.getX(w) * 2 * al * .97 + CAJ[0], p.getY(w) * 2 * al + .02, p.getZ(w) * 2 * al * .97 + CAJ[1]); Q.setFromEuler(E.set((rnd() - .5) * .3, i, (rnd() - .5) * .3)); M.compose(v, Q, S.setScalar(1.15)); cj.setMatrixAt(i, M); cj.setColorAt(i, c.set(['#E23B25', '#F0A72E', '#E8662B', '#F2C53A'][i % 4])); v.y -= .335; M.compose(v, Q, S); cs.setMatrixAt(i, M); });
    for (const o of [caj, cj, cs]) { o.castShadow = true; o.receiveShadow = o === caj; o.frustumCulled = false; tudo.add(o); }
  }).catch(() => {});
  return tudo;
}
