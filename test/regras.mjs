// Regras: casos certos na unha e centenas de partidas só de robôs, conferindo o dinheiro a cada jogada.
import assert from 'node:assert';
import { CASAS, CARTAS, HABEAS, BONECOS, PULO, tempoAnda } from '../public/dados.js';
import { novoJogo, age, robo, daVez, aluguel, patrimonio, grupoCheio, podeConstruir, INICIAL, EXTRA, xp, nivel, xpDoNivel, RODADAS } from '../public/regras.js';
import { casas, PERTO } from '../public/casario.js';
casas.forEach((a, i) => casas.slice(0, i).forEach(b => assert.ok(a.cor !== b.cor || Math.hypot(a.x - b.x, a.z - b.z) >= PERTO, 'casas vizinhas da mesma cor')));
const semente = n => () => { n = n + 0x6D2B79F5 | 0; let t = Math.imul(n ^ n >>> 15, 1 | n); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 2 ** 32; };
const fila = (...d) => () => (d.shift() - .5) / 6;
const mesa = (n = 4, o = {}) => { const s = novoJogo({ ...o, jogs: Array.from({ length: n }, (_, i) => ({ nome: 'J' + i, boneco: 'caju', robo: true, time: i % 2 })) }, o.rnd || semente(1)); for (const p of s.jog) p.grana = INICIAL; return s; }; // todos iguais: o extra por posição tem teste próprio
const ok = (s, j, a, r) => { const x = age(s, j, a, r); assert.ok(!x.erro, x.erro); return x.ev; }, nao = (s, j, a, re) => assert.match(age(s, j, a, () => 0).erro || 'passou', re);

assert.equal(CASAS.length, 40); assert.equal(CARTAS.length, 32); assert.match(CARTAS[HABEAS][0], /Habeas/); assert.match(CARTAS[31][0], /Detenção/);
{ // menor dado começa; empate joga de novo
  const s = mesa(3, { rnd: (() => { const f = [6, 6, 2, 1, 1, 2, 5, 5, 1, 1], g = fila(...f); return () => g() || .5; })() });
  assert.equal(s.tiros.length, 5); assert.equal(s.ordem[2], 0); assert.deepEqual(s.ordem, [2, 1, 0]);
}
{ // compra, aluguel, grupo cheio, construção por igual, hipoteca
  const s = mesa(2); s.ordem = [0, 1];
  ok(s, 0, { t: 'rolar' }, fila(1, 2)); assert.equal(s.fase, 'comprar'); nao(s, 1, { t: 'comprar' }, /comprar/); ok(s, 0, { t: 'comprar' }); assert.equal(s.jog[0].grana, INICIAL - 80);
  nao(s, 0, { t: 'rolar' }, /dados/); ok(s, 0, { t: 'passar' }); assert.equal(daVez(s), 1);
  ok(s, 1, { t: 'rolar' }, fila(1, 2)); assert.equal(s.jog[1].grana, INICIAL - 12); assert.equal(s.jog[0].grana, INICIAL - 80 + 12); ok(s, 1, { t: 'passar' });
  s.tit[1] = { d: 0, c: 0, h: 0 }; assert.equal(aluguel(s, 1), 18); assert.ok(podeConstruir(s, 0, 1));
  ok(s, 0, { t: 'construir', c: 1 }); nao(s, 0, { t: 'construir', c: 1 }, /construir/); ok(s, 0, { t: 'construir', c: 3 }); assert.equal(aluguel(s, 3), 60);
  nao(s, 0, { t: 'hipotecar', c: 1 }, /casas/); nao(s, 1, { t: 'venderCasa', c: 1 }, /vez/); ok(s, 0, { t: 'venderCasa', c: 1 }); nao(s, 0, { t: 'venderCasa', c: 1 }, /casa para vender/); ok(s, 0, { t: 'venderCasa', c: 3 });
  ok(s, 0, { t: 'hipotecar', c: 1 }); assert.equal(aluguel(s, 1), 0); const g = s.jog[0].grana; ok(s, 0, { t: 'resgatar', c: 1 }); assert.equal(s.jog[0].grana, g - 36);
}
{ // detenção: três duplas; fiança depois da 3ª falha; dupla solta sem jogar de novo
  const s = mesa(2); s.ordem = [0, 1]; s.tit = Object.fromEntries(CASAS.map((c, i) => [i, c]).filter(([, c]) => c.p).map(([i]) => [i, { d: 0, c: 0, h: 0 }]));
  ok(s, 0, { t: 'rolar' }, fila(3, 3)); ok(s, 0, { t: 'passar' }); assert.equal(daVez(s), 0); ok(s, 0, { t: 'rolar' }, fila(3, 3)); ok(s, 0, { t: 'passar' }); ok(s, 0, { t: 'rolar' }, fila(2, 2));
  assert.equal(s.jog[0].casa, 10); assert.equal(s.jog[0].preso, 1); ok(s, 0, { t: 'passar' }); assert.equal(daVez(s), 1);
  for (let i = 0; i < 3; i++) { s.vez = 0; s.fase = 'rolar'; const g = s.jog[0].grana; ok(s, 0, { t: 'rolar' }, fila(1, 2)); assert.equal(s.jog[0].casa, i < 2 ? 10 : 13); if (i === 2) assert.equal(s.jog[0].grana, g - 50); }
  Object.assign(s.jog[0], { casa: 10, preso: 1 }); s.fase = 'rolar'; ok(s, 0, { t: 'rolar' }, fila(1, 1)); assert.equal(s.jog[0].casa, 12); ok(s, 0, { t: 'passar' }); assert.equal(daVez(s), 1);
}
{ // dívida: vende para pagar; sem saída, falência e títulos voltam ao banco
  const s = mesa(3); s.ordem = [0, 1, 2]; s.tit[39] = { d: 1, c: 0, h: 0 }; s.tit[1] = { d: 0, c: 0, h: 0 }; s.jog[0].grana = 40; s.jog[0].casa = 36;
  ok(s, 0, { t: 'rolar' }, fila(1, 2)); assert.equal(s.fase, 'divida'); nao(s, 0, { t: 'passar' }, /passar/); ok(s, 0, { t: 'hipotecar', c: 1 }); assert.equal(s.jog[0].grana, 10); assert.equal(s.fase, 'livre');
  ok(s, 0, { t: 'passar' }); s.vez = 0; s.fase = 'rolar'; s.jog[0].casa = 36; const g = s.jog[1].grana; ok(s, 0, { t: 'rolar' }, fila(1, 2)); ok(s, 0, { t: 'resolver' }); assert.equal(s.jog[0].falido, 1); assert.equal(s.jog[1].grana, g + 10); assert.ok(!s.tit[1]); assert.equal(daVez(s), 1); assert.ok(s.jog[1].f.faliu);
}
{ // troca, e proteção contra proposta torta
  const s = mesa(3); s.ordem = [0, 1, 2]; s.tit = { 1: { d: 0, c: 0, h: 0 }, 3: { d: 1, c: 0, h: 0 }, 6: { d: 0, c: 0, h: 0 } };
  nao(s, 0, { t: 'propor', p: { para: 1, quero: [6] } }, /dono/); nao(s, 0, { t: 'propor', p: { para: 1, quero: [3], douG: -5 } }, /inválida/); nao(s, 0, { t: 'propor', p: { para: 1, quero: [3], douG: NaN } }, /inválida/); nao(s, 0, { t: 'propor', p: { para: 1, quero: [3], douG: 9999 } }, /dinheiro/); nao(s, 0, { t: 'propor', p: { para: 1, dou: [1, 1], quero: [3] } }, /inválida/); nao(s, 0, { t: 'propor' }, /quem/);
  ok(s, 0, { t: 'propor', p: { para: 1, dou: [6], quero: [3], douG: 50 } }); nao(s, 0, { t: 'rolar' }, /proposta/); nao(s, 2, { t: 'aceitar' }, /existe/); ok(s, 1, { t: 'aceitar' }); assert.equal(s.tit[3].d, 0); assert.equal(s.tit[6].d, 1); assert.ok(s.jog[0].f.grupo); assert.equal(s.jog[1].grana, INICIAL + 50);
}
{ // duplas: ordem alternada, grupo somado, sem aluguel entre os dois, ajuda na dívida, vitória da dupla
  const s = mesa(4, { dupla: true, rnd: semente(7) }), t = s.ordem.map(j => s.jog[j].time); assert.ok(t[0] === t[2] && t[1] === t[3] && t[0] !== t[1]);
  s.ordem = [0, 1, 2, 3]; s.vez = 0; s.tit = { 37: { d: 0, c: 0, h: 0 }, 39: { d: 2, c: 0, h: 0 } }; assert.ok(grupoCheio(s, 0, 7)); assert.ok(podeConstruir(s, 0, 37)); assert.ok(!podeConstruir(s, 0, 39));
  s.jog[0].casa = 36; ok(s, 0, { t: 'rolar' }, fila(1, 2)); assert.equal(s.jog[0].grana, INICIAL); ok(s, 0, { t: 'passar' });
  s.jog[1].casa = 36; s.jog[1].grana = 10; ok(s, 1, { t: 'rolar' }, fila(1, 2)); assert.equal(s.divida.v, 120); nao(s, 2, { t: 'mandar', para: 1, v: 200 }, /dupla/); ok(s, 3, { t: 'mandar', para: 1, v: 110 }); assert.equal(s.fase, 'livre'); assert.equal(s.jog[1].grana, 0);
  s.fase = 'divida'; s.divida = { v: 999, para: 0, m: 'x' }; ok(s, 1, { t: 'resolver' }); assert.ok(!s.fim); s.vez = 3; s.jog[3].grana = 0; s.fase = 'divida'; s.divida = { v: 9, para: 0, m: 'x' }; ok(s, 3, { t: 'resolver' }); assert.deepEqual([...s.fim.venc].sort(), [0, 2]);
}
{ // a dupla paga a fiança: quem anda é o preso; proposta adulterada não engana ninguém
  const s = mesa(4, { dupla: true }); s.ordem = [0, 1, 2, 3]; Object.assign(s.jog[0], { casa: 10, preso: 3, grana: 0 }); s.jog[2].casa = 20;
  ok(s, 0, { t: 'rolar' }, fila(1, 2)); assert.equal(s.fase, 'divida'); ok(s, 2, { t: 'mandar', para: 0, v: 50 }); assert.equal(s.jog[0].casa, 13); assert.equal(s.jog[2].casa, 20); assert.equal(s.jog[0].grana, 0);
  const z = mesa(2); z.ordem = [0, 1]; z.tit = { 1: { d: 0, c: 0, h: 0 }, 39: { d: 1, c: 0, h: 0 } };
  for (const ruim of [[1], '1', { toString: 1 }, null, 1.5]) nao(z, 0, { t: 'propor', p: { para: 1, dou: [ruim, ruim], quero: [39] } }, /inválida/);
  for (const c of [[1], { toString: 1 }, '__proto__', -1, 99]) nao(z, 0, { t: 'hipotecar', c }, /seu/); nao(z, 0, null, /desconhecida/); nao(z, 0, { t: 'propor', p: { para: { toString: 1 }, dou: [1], quero: [] } }, /quem/);
}
assert.equal(xpDoNivel(3), 205); assert.equal(nivel(204), 2); assert.equal(nivel(205), 3); assert.equal(xpDoNivel(50), 10780); assert.equal(nivel(1e9), 50);

const N = Number(process.env.PARTIDAS) || 400, q = (l, p) => l.sort((a, b) => a - b)[Math.floor(l.length * p)];
for (const [modo, dupla, n] of [['completo', false, 4], ['completo', true, 4], ['rapido', false, 4], ['rapido', true, 4], ['completo', false, 2], ['rapido', false, 3]]) {
  const rod = [], jogadas = [], fal = [], prim = Array(n).fill(0), pontos = [], limite = [0];
  for (let i = 0; i < N; i++) {
    const rnd = semente(i * 977 + n), s = novoJogo({ modo, dupla, jogs: Array.from({ length: n }, (_, k) => ({ nome: 'R' + k, boneco: 'caju', robo: true, time: k % 2 })) }, rnd); let k = 0, dados = 0;
    while (!s.fim) {
      let j, a; for (j = 0; j < n && !(a = robo(s, j)); j++); assert.ok(a, 'ninguém pode agir: ' + s.fase);
      const { erro } = age(s, j, a, rnd); assert.ok(!erro, `${erro} ${JSON.stringify(a)}`); if (a.t === 'rolar') dados++;
      for (const p of s.jog) assert.ok(p.grana >= 0 && p.grana * 2 === Math.floor(p.grana * 2), 'dinheiro ' + p.grana);
      for (const [c, t] of Object.entries(s.tit)) { assert.ok(!s.jog[t.d].falido); assert.ok(Number.isInteger(t.c) && t.c >= 0 && t.c <= 5 && !(t.c && (t.h || CASAS[c].g === undefined))); }
      assert.equal(s.baralho.length + s.jog.reduce((v, p) => v + p.habeas, 0), 32); assert.ok(++k < 20000, 'partida travou');
    }
    rod.push(s.fim.rodada); jogadas.push(dados); fal.push(s.jog.filter(p => p.falido).length); if (s.fim.rodada >= RODADAS[modo] ) limite[0]++; for (const v of s.fim.venc) prim[s.ordem.indexOf(v)]++; pontos.push(...s.jog.map((_, j) => xp(s, j).total));
  }
  console.log(`${modo}${dupla ? ' dupla' : ''} ${n}j: rodadas ${q(rod, .25)}/${q(rod, .5)}/${q(rod, .75)} · dados ${q(jogadas, .5)} · falências ${(fal.reduce((a, b) => a + b) / N).toFixed(1)} · até o limite ${Math.round(100 * limite[0] / N)}% · vitórias por ordem ${prim.map(v => Math.round(100 * v / N))} · XP médio ${Math.round(pontos.reduce((a, b) => a + b) / pontos.length)}`);
}
// carros e pessoas: a volta da quadra fecha sem salto e nunca sai da pista
{ const { volta } = await import('../public/volta.js'), p = volta([-4.5, -1.45, 1.3, 4.5], .085, .1); let a = p.em(0); for (let i = 1; i <= 400; i++) { const b = p.em(p.L * i / 400); assert.ok(Math.hypot(b[0] - a[0], b[1] - a[1]) < p.L / 399 + 1e-6 && b[0] >= -4.416 && b[0] <= -1.534 && b[1] >= 1.384 && b[1] <= 4.416, 'volta ' + i); a = b; } }
{ // quem joga depois começa com mais; e servidor e robô esperam o boneco chegar
  const s = novoJogo({ modo: 'rapido', jogs: ['a', 'b', 'c', 'd'].map(nome => ({ nome, boneco: 'caju' })) }, semente(7)); assert.deepEqual(s.ordem.map(j => s.jog[j].grana), [0, 1, 2, 3].map(i => INICIAL + EXTRA * i));
  for (const { k, e } of BONECOS) for (const n of [1, 6, 12]) assert.ok(tempoAnda(e, n) >= 260 + (e.voa ? 600 + n * e.ms * .5 : n * (e.ms + (e.mola ? 220 : 0)) * PULO) + 100, k); }
console.log('REGRAS OK');
{ // caiu no próprio terreno: constrói ali mesmo, quantas quiser, sem o grupo completo; saiu dali, não constrói mais
  const s = mesa(2); s.ordem = [0, 1]; s.tit = { 3: { d: 0, c: 0, h: 0 }, 1: { d: 1, c: 2, h: 0 } }; nao(s, 0, { t: "construir", c: 3 }, /construir/); ok(s, 0, { t: "rolar" }, fila(1, 2)); assert.equal(s.obra, 3);
  const g = s.jog[0].grana; for (const q of [0, 6, 1.5, "2", -1]) nao(s, 0, { t: "construir", c: 3, q }, /construir/); ok(s, 0, { t: "construir", c: 3, q: 3 }); assert.equal(s.tit[3].c, 3); assert.equal(s.jog[0].grana, g - 150); nao(s, 0, { t: "construir", c: 3, q: 3 }, /construir/); ok(s, 0, { t: "construir", c: 3, q: 2 }); assert.ok(s.jog[0].f.hotel);
  nao(s, 0, { t: "hipotecar", c: 3 }, /casas/); ok(s, 0, { t: "venderCasa", c: 3 }); ok(s, 0, { t: "passar" }); assert.equal(s.obra, null); s.vez = 0; nao(s, 0, { t: "construir", c: 3 }, /construir/); s.obra = 3; s.jog[0].grana = 49; nao(s, 0, { t: "construir", c: 3 }, /construir/);
}
// toda casa à venda tem foto com autor e licença
{ const { FOTOS } = await import('../public/dados.js'), { existsSync } = await import('node:fs'); CASAS.forEach((k, i) => assert.equal(!!k.p, !!(FOTOS[i]?.[2] && existsSync(new URL(`../public/lugares/${i}.webp`, import.meta.url))), 'foto da casa ' + i)); }
