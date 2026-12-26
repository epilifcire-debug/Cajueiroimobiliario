// Miniaturas do centro do tabuleiro. Tudo vira uma malha só com cor por vértice, para ter detalhe sem pesar no celular.
import * as T from 'three';
export const praia = z => { const v = (z + 6.65) / 13.3; let a = 0, b = 1; for (let i = 0; i < 20; i++) { const t = (a + b) / 2, y = 3 * (1 - t) ** 2 * t * .3 + 3 * (1 - t) * t * t * .52 + t ** 3; y < v ? a = t : b = t; } const t = a; return ((1 - t) ** 3 * .87 + 3 * (1 - t) ** 2 * t * .65 + 3 * (1 - t) * t * t * .83 + t ** 3 * .67) * 13.3 - 6.65; }; // x da beira d'água, a mesma curva de pintaTabuleiro
const sorte = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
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

export function maquetes() {
  const P = [], N = [], K = [], base = new T.Matrix4(), M = new T.Matrix4(), n3 = new T.Matrix3(), v = new T.Vector3(), c = new T.Color(), um = new T.Vector3(1, 1, 1), E = new T.Euler(), Q = new T.Quaternion(), S = new T.Vector3();
  const lugar = (x, z, r = 0, s = 1) => base.compose(new T.Vector3(x, 0, z), Q.setFromEuler(E.set(0, r, 0)), um.clone().multiplyScalar(s));
  const poe = (g, cor, x = 0, y = 0, z = 0, r = [0, 0, 0], s = [1, 1, 1]) => {
    M.compose(v.set(x, y, z), Q.setFromEuler(E.set(...r)), S.set(...s)).premultiply(base); n3.getNormalMatrix(M); const f = g.index ? g.toNonIndexed() : g, p = f.attributes.position, n = f.attributes.normal; c.set(cor);
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(M); P.push(v.x, v.y, v.z); const e = .74 + .26 * Math.min(1, Math.max(0, v.y) / .4); K.push(c.r * e, c.g * e, c.b * e); v.fromBufferAttribute(n, i).applyMatrix3(n3).normalize(); N.push(v.x, v.y, v.z); }
  };
  const rnd = sorte(7), PI = Math.PI, arv = [];

  // Arcos da Orla: quatro arcos colados, os do meio mais altos
  lugar(1.75, 2.75, .3, 1.05); poe(cil(1.12, 1.16, .05, 40), '#EBDDBE', 0, .025, 0); poe(cil(.98, .98, .012, 40), '#D9C49A', 0, .056, 0);
  [[-.63, 1], [-.21, 1.5], [.21, 1.42], [.63, .95]].forEach(([x, h], i) => { const s = new T.Shape(), r = .21, f = .115; s.moveTo(-r, 0); s.lineTo(-r, h - r); s.absarc(0, h - r, r, PI, 0, true); s.lineTo(r, 0); s.lineTo(f, 0); s.lineTo(f, h - r); s.absarc(0, h - r, f, 0, PI); s.lineTo(-f, 0); s.closePath();
    poe(new T.ExtrudeGeometry(s, { depth: .15, bevelEnabled: true, bevelSize: .012, bevelThickness: .012, bevelSegments: 1, curveSegments: 14 }), i % 2 ? '#8A7BB0' : '#7C6DA3', x, .05, -.075); });
  const letreiro = base.clone().multiply(new T.Matrix4().makeTranslation(0, .19, .62));

  // Catedral Metropolitana: duas torres com agulha, frontão e janelas em ogiva
  const cal = '#F2F0EA', som = '#DAD8D2', tel = '#6A625C', azj = '#5E7F98', mad = '#5B4636';
  lugar(-2.85, -2.75, .5, 1.12); poe(caixa(1.5, .07, 2), '#CFC3AC', 0, .035, -.1); poe(caixa(1.1, .05, .3), '#DDD2BC', 0, .09, .86);
  poe(caixa(.8, .9, 1.35), cal, 0, .5, -.3); poe(prisma(.94, .42, 1.42), tel, 0, .95, -.3); for (const s of [-1, 1]) { poe(caixa(.26, .52, 1.3), cal, s * .5, .32, -.3); poe(caixa(.32, .05, 1.36), tel, s * .5, .6, -.3, [0, 0, -s * .3]); for (let i = 0; i < 5; i++) { poe(ogiva(.1, .26), azj, s * .62, .18, -.82 + i * .26, [0, s * PI / 2, 0]); poe(caixa(.05, .5, .05), som, s * .64, .3, -.95 + i * .26); } }
  poe(caixa(.62, 1.02, .16), cal, 0, .56, .46); poe(prisma(.66, .34, .16), cal, 0, 1.07, .46); poe(caixa(.66, .035, .19), som, 0, 1.06, .46); poe(caixa(.03, .2, .03), '#8C6A3A', 0, 1.5, .46); poe(caixa(.11, .03, .03), '#8C6A3A', 0, 1.53, .46);
  [-.19, 0, .19].forEach((x, i) => { poe(ogiva(.14, i === 1 ? .38 : .32), mad, x, .07, .54); poe(ogiva(.09, .24), azj, x, .68, .54); }); poe(cil(.06, .06, .03, 14), azj, 0, 1.2, .54, [PI / 2, 0, 0]);
  for (const s of [-1, 1]) { const x = s * .45; poe(caixa(.33, 1.36, .33), cal, x, .72, .44); for (const y of [.52, .94, 1.38]) poe(caixa(.38, .045, .38), som, x, y, .44); poe(ogiva(.13, .3), mad, x, .07, .6); poe(ogiva(.11, .26), azj, x, .58, .6); poe(ogiva(.07, .28), mad, x - .055, 1.01, .6); poe(ogiva(.07, .28), mad, x + .055, 1.01, .6); poe(ogiva(.11, .28), mad, x + s * .155, 1.01, .44, [0, s * PI / 2, 0]);
    poe(cil(.005, .19, .82, 8), tel, x, 1.81, .44); for (const a of [-1, 1]) for (const b of [-1, 1]) poe(cil(.002, .035, .16, 4), cal, x + a * .15, 1.48, .44 + b * .15); poe(bola(.02, 6, 5), '#C9A24A', x, 2.23, .44); poe(caixa(.014, .12, .014), '#8C6A3A', x, 2.3, .44); poe(caixa(.06, .014, .014), '#8C6A3A', x, 2.31, .44); }

  // Ponte do Imperador: portal de duas colunas com estátuas, avançando para dentro do rio
  lugar(praia(-2.35) - .75, -2.35, PI / 2); poe(caixa(.8, .1, 2), '#D9CBAE', 0, .09, .7); for (let i = 0; i < 9; i++) poe(caixa(.5, .012, .07), i % 2 ? '#4A4640' : '#F0EADB', 0, .146, -.15 + i * .21); for (const s of [-1, 1]) { poe(caixa(.06, .2, 1.86), cal, s * .38, .22, .76); poe(caixa(.09, .035, 1.9), som, s * .38, .33, .76); for (let i = 0; i < 4; i++) poe(cil(.05, .06, .2, 8), '#A89C86', s * .3, .03, .2 + i * .45);
    poe(caixa(.24, .16, .24), som, s * .36, .2, -.22); poe(cil(.075, .09, .66, 12), cal, s * .36, .6, -.22); poe(cil(.085, .085, .03, 12), som, s * .36, .5, -.22); poe(caixa(.21, .07, .21), som, s * .36, .95, -.22); poe(caixa(.17, .08, .17), cal, s * .36, 1.02, -.22);
    poe(cil(.03, .055, .2, 8), cal, s * .36, 1.15, -.22); poe(bola(.036, 8, 6), cal, s * .36, 1.29, -.22); poe(cil(.012, .014, .16, 5), cal, s * .36 + .05, 1.29, -.22, [0, 0, -.6]); for (const t of [-1, 1]) { poe(new T.TorusGeometry(.055, .009, 5, 12, 5), '#3A3A3A', s * .36 + t * .17, .96, -.22); poe(bola(.022, 6, 5), '#FFE9A8', s * .36 + t * .17, .96, -.22); } }

  // Museu da Gente Sergipana: casarão de dois andares, platibanda e janelas altas
  const cre = '#F1E6C4', fri = '#9DB7C6', ven = '#7F9AAB';
  lugar(-2.75, 2.7, .38, 1.02); poe(caixa(2.3, .05, 1.2), '#CDBFA2', 0, .025, .05); poe(caixa(2.02, .86, .76), cre, 0, .47, -.05); poe(caixa(1.9, .02, .64), '#B5482B', 0, .97, -.05);
  for (const [x, w] of [[-.88, .3], [0, .56], [.88, .3]]) { poe(caixa(w, .92, .82), cre, x, .5, -.03); poe(caixa(w + .05, .04, .87), fri, x, .92, -.03); poe(caixa(w, .14, .8), cre, x, 1.01, -.03); for (const s of [-1, 1]) { poe(cil(.012, .03, .05, 8), fri, x + s * (w / 2 - .04), 1.11, .33); poe(bola(.028, 8, 6), cre, x + s * (w / 2 - .04), 1.15, .33); } }
  poe(caixa(2.08, .035, .82), fri, 0, .5, -.05); poe(caixa(2.08, .04, .82), fri, 0, .9, -.05); poe(caixa(2.04, .08, .03), cre, 0, 1.0, .32); for (let i = 0; i < 21; i++) poe(caixa(.02, .06, .034), fri, -.95 + i * .095, .955, .325);
  [-.88, -.62, -.42, -.18, 0, .18, .42, .62, .88].forEach((x, i) => { const z = [0, 3, 4, 5, 8].includes(i) ? .38 : .33; poe(caixa(.115, .29, .01), cal, x, .7, z + .005); poe([0, 4, 8].includes(i) ? janela(.09, .27) : caixa(.085, .25, .02), ven, x, [0, 4, 8].includes(i) ? .565 : .7, z + ([0, 4, 8].includes(i) ? 0 : .006)); if (i === 4) poe(janela(.14, .36, .03), mad, 0, .05, z); else { poe(caixa(.115, .27, .01), cal, x, .27, z + .005); poe(caixa(.085, .23, .02), ven, x, .27, z + .006); } });
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) for (const y of [.27, .7]) poe(caixa(.02, .23, .085), ven, s * 1.035, y, -.27 + i * .22); poe(caixa(.4, .05, .2), '#DDD2BC', 0, .06, .47);

  // o caranguejo gigante da Passarela
  const garra = (R, r, w) => { const g = new T.TorusGeometry(R, 1, 8, 12, w), p = g.attributes.position, o = new T.Vector3(); for (let i = 0; i < p.count; i++) { const k = i % 13 / 12, a = k * w; o.set(Math.cos(a) * R, Math.sin(a) * R, 0); v.fromBufferAttribute(p, i).sub(o).multiplyScalar(r * (1 - k * .92)).add(o); p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); return g; }; // pinça que afina até a ponta
  const ver = '#D7352A', esc = '#A8231F', ama = '#F2CB3E';
  lugar(praia(.35) - 1.05, .35, .75, .92); poe(cil(.98, 1.02, .05, 36), '#4FAE95', 0, .025, 0); poe(bola(.42, 24, 14), ver, 0, .4, -.05, [.12, 0, 0], [1.25, .55, .92]); poe(bola(.4, 20, 10), '#F0C9A0', 0, .33, 0, [.1, 0, 0], [1.18, .42, .9]);
  for (const s of [-1, 1]) { poe(cil(.022, .028, .2, 8), esc, s * .15, .66, .22, [.25, 0, 0]); poe(bola(.06, 10, 8), '#FFF6DC', s * .15, .77, .25); poe(bola(.032, 8, 6), '#1E1712', s * .15, .775, .296);
    for (let i = 0; i < 4; i++) { const z = -.36 + i * .17, a = (i - 1.7) * .28; poe(cil(.034, .046, .42, 7), ver, s * .66, .46, z + a * .3, [a, 0, -s * 1.02]); poe(cil(.012, .034, .46, 7), esc, s * .92, .28, z + a * .62, [-a * .5, 0, s * .28]); }
    const g = s > 0 ? 1.2 : .95; poe(cil(.06, .08, .36, 8), ver, s * .5, .36, .32, [1.2, 0, -s * .7]); poe(bola(.16, 16, 12), ver, s * .5, .27, .58, [0, -s * .35, 0], [1.05 * g, .75 * g, 1.2 * g]);
    for (const [r, u, w] of [[.085, 0, 2.3], [.06, 1, 1.9]]) poe(garra(.17 * g, r * g, w), u ? '#F7DE7A' : ama, s * (.5 - .02 * g), .28, .64 + .06 * g, [PI / 2, 0, 0], [s * (u ? -1 : 1), 1, 1.2]); }
  poe(new T.TorusGeometry(.12, .012, 5, 12, 2.4), esc, 0, .4, .345, [0, 0, .37 + PI], [1, .5, 1]);

  // coqueiros na areia
  const folha = new T.PlaneGeometry(.17, .78, 2, 6).translate(0, .39, 0), fp = folha.attributes.position; for (let i = 0; i < fp.count; i++) { const x = fp.getX(i), y = fp.getY(i), k = y / .78; fp.setXYZ(i, x * (1 - k * .85) * (k < .1 ? .4 : 1), y * (1 - k * .18), k * k * .62 + Math.abs(x) * .5 - k * .08); } folha.computeVertexNormals();
  const coqueiro = (x, z, h, r) => { lugar(x, z, r); let px = 0; for (let i = 0; i < 5; i++) { const q = h / 5, d = .02 + i * .018; poe(cil(.026 - i * .002, .03 - i * .002, q * 1.04, 7), i % 2 ? '#A98A62' : '#8F7350', px + d / 2, q * (i + .5), 0, [0, 0, -d / q]); px += d; } for (let i = 0; i < 10; i++) { const t = i % 2 ? .8 : 1; poe(folha, ['#3E8E41', '#57A64A', '#4B9A3C'][i % 3], px, h, 0, [0, i * PI / 5, 0], [1, i % 2 ? 1.5 : 1, t]); } for (let i = 0; i < 3; i++) poe(bola(.035, 7, 6), '#8A6A2E', px + Math.cos(i * 2.1) * .05, h - .04, Math.sin(i * 2.1) * .05); };
  folha.rotateX(.95); for (const [z, d, h] of [[-3.3, .5, 1], [-1.35, .42, 1.15], [-.85, .75, .85], [1.5, .28, 1.05], [3.75, .3, .95], [-3.05, .85, .8]]) coqueiro(praia(z) - d, z, h, rnd() * 6);

  // casario colonial e arvoredo nos quarteirões livres
  const longe = [[-.9, -.3, 1.75], [-2.85, -2.75, 1.45], [-2.75, 2.7, 1.45], [1.75, 2.75, 1.25], [praia(.35) - 1.05, .35, 1.05], [praia(-2.35) - .4, -2.35, .8]], tons = ['#E8734A', '#F2C14E', '#6FB3C8', '#8CBF6B', '#D98BA0', '#F4EBD5', '#C9A0DC'];
  for (let a = 0; a < 9; a++) for (let b = 0; b < 9; b++) { const x = -3.3 + a * .825, z = -3.3 + b * .825; if (x > praia(z) - .85 || longe.some(([p, q, r]) => Math.hypot(p - x, q - z) < r)) continue; const k = rnd();
    if (k < .62) for (const s of [-1, 1]) { lugar(x + s * .17, z, rnd() < .5 ? 0 : PI); const h = .24 + rnd() * .14, t = tons[rnd() * 7 | 0]; poe(caixa(.31, h, .4), t, 0, h / 2, 0); poe(prisma(.46, .13, .35).rotateY(PI / 2), '#B8502F', 0, h, 0); poe(caixa(.33, .025, .42), '#FFF7E3', 0, h - .012, 0); poe(janela(.075, .16, .02), mad, 0, 0, .195); for (const q of [-1, 1]) { poe(caixa(.06, .09, .02), '#FFF7E3', q * .1, .13, .2); poe(caixa(.042, .07, .024), '#3E6C86', q * .1, .13, .2); } }
    else for (const q of [-1, 1]) arv.push([x + q * .19, z + (rnd() - .5) * .4, .5 + rnd() * .22]); }

  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(K, 3));
  const tudo = new T.Group(), cidade = new T.Mesh(g, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })); cidade.castShadow = cidade.receiveShadow = true; tudo.add(cidade);

  // letreiro "Eu amo Aracaju" na frente dos Arcos
  const lc = document.createElement('canvas'), lx = lc.getContext('2d'); lc.width = 1024; lc.height = 192; lx.font = '190px "Lilita One",sans-serif'; const txt = [...'EU♥ARACAJU'], tl = txt.map(u => lx.measureText(u).width), kx = 1010 / tl.reduce((a, b) => a + b); lx.scale(kx, 1); lx.lineWidth = 10; lx.strokeStyle = '#FFF7E3'; let ox = 7 / kx;
  txt.forEach((u, i) => { lx.fillStyle = ['#2F78B7', '#F2B632', '#D2272F', '#C04A9A', '#2C8F4A', '#8E6BB8', '#E8734A', '#F2B632', '#2F9BB0', '#2F78B7'][i]; lx.strokeText(u, ox, 162); lx.fillText(u, ox, 162); ox += tl[i]; });
  const lt = new T.CanvasTexture(lc); lt.colorSpace = T.SRGBColorSpace; const placa = new T.Mesh(new T.PlaneGeometry(1.5, .28), new T.MeshLambertMaterial({ map: lt, alphaTest: .5, side: T.DoubleSide })); placa.applyMatrix4(letreiro); placa.castShadow = true; tudo.add(placa);

  // árvores do Eric (Tripo): a grande é o cajueiro do centro, com os cajus pendurados; a leve repete nos quarteirões
  Promise.all(['g', 'm'].map(k => fetch(`/m/arvore_${k}.json`).then(r => { if (!r.ok) throw r.status; return r.json(); }).then(d => lerMalha(d[0])))).then(([gr, le]) => {
    const mt = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), caj = new T.Mesh(gr, mt), al = 3.5; caj.scale.setScalar(2 * al); caj.position.set(-.9, -.03, -.3);
    const mu = new T.InstancedMesh(le, mt, arv.length); arv.forEach(([x, z, h], i) => { M.compose(v.set(x, -.005, z), Q.setFromEuler(E.set(0, i * 2.4, 0)), S.setScalar(2 * h)); mu.setMatrixAt(i, M); mu.setColorAt(i, c.set(['#ffffff', '#e4f5d0', '#fff3c9'][i % 3])); });
    const perfil = [[0, 0], [.05, .004], [.088, .05], [.09, .1], [.074, .17], [.055, .23], [.03, .262], [0, .268]].map(p => new T.Vector2(...p)), NC = 30, cj = new T.InstancedMesh(new T.LatheGeometry(perfil, 14).rotateX(PI), new T.MeshPhongMaterial({ shininess: 60, specular: '#7A5030' }), NC), cs = new T.InstancedMesh(new T.TorusGeometry(.036, .026, 7, 10, 3.3), new T.MeshPhongMaterial({ color: '#7D7355', shininess: 20 }), NC);
    // cada caju pende de uma folha da borda, espalhados em volta da copa
    const p = gr.attributes.position, pend = []; for (let i = 0; i < NC; i++) { const a = i * 2.4, alt = .3 + (i * 7 % 10) * .05; let m = -9, w = 0; for (let j = 0; j < p.count; j += 3) { const y = p.getY(j) * 2; if (Math.abs(y - alt) > .035) continue; const n = p.getX(j) * Math.cos(a) + p.getZ(j) * Math.sin(a); if (n > m) { m = n; w = j; } } pend.push(w); }
    pend.forEach((w, i) => { v.set(p.getX(w) * 2 * al * .97 - .9, p.getY(w) * 2 * al + .02, p.getZ(w) * 2 * al * .97 - .3); Q.setFromEuler(E.set((rnd() - .5) * .3, i, (rnd() - .5) * .3)); M.compose(v, Q, S.setScalar(1.15)); cj.setMatrixAt(i, M); cj.setColorAt(i, c.set(['#E23B25', '#F0A72E', '#E8662B', '#F2C53A'][i % 4])); v.y -= .335; M.compose(v, Q, S); cs.setMatrixAt(i, M); });
    for (const o of [caj, mu, cj, cs]) { o.castShadow = true; o.receiveShadow = o === caj || o === mu; o.frustumCulled = false; tudo.add(o); }
  }).catch(() => {});
  return tudo;
}
