// Regras do Cajueiro Imobiliário. Não conhece tela nem rede: roda no servidor, no navegador (treino) e nos testes.
// Dinheiro em milhares. O estado é JSON puro; o acaso entra por `rnd` (função 0..1), para o servidor sortear.
import { CASAS, CASA, CARTAS, HABEAS, CADEIA, BONECOS, tempoAnda } from './dados.js';

// EXTRA: a cada posição na ordem, um pouco mais de dinheiro. Sem isso, com 4 na mesa, o 1º vencia 29% e o 4º 20%
export const INICIAL = 2558, EXTRA = 150, VOLTA = 200, FIANCA = 50, PRESO = 10, RODADAS = { rapido: 20, completo: 150 };
const PCT = [.15, .75, 1.8, 3.75, 4.8, 6], CIAS = CASAS.map((c, i) => c.c ? i : -1).filter(i => i >= 0);
export const GRUPOS = [0, 1, 2, 3, 4, 5, 6, 7].map(g => CASAS.map((c, i) => c.g === g ? i : -1).filter(i => i >= 0));
const dado = rnd => 1 + Math.floor(rnd() * 6), embaralha = (l, rnd) => { for (let i = l.length; i-- > 1;) { const j = Math.floor(rnd() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };

// jogs: [{ nome, boneco, robo, time }] — time só vale em duplas (0 ou 1, dois em cada)
export function novoJogo({ modo = 'rapido', dupla = false, jogs }, rnd) {
  const n = jogs.length, tiros = [];
  if (!RODADAS[modo] || n < 2 || n > 4 || (dupla && (n !== 4 || jogs.filter(j => j.time === 0).length !== 2 || jogs.filter(j => j.time === 1).length !== 2))) throw new Error('Mesa inválida');
  // menor dado começa; quem empata joga de novo só entre si
  const ordena = l => {
    const r = l.map(j => { const a = dado(rnd), b = dado(rnd); tiros.push([j, a, b]); return [j, a + b]; });
    return [...new Set(r.map(x => x[1]))].sort((a, b) => a - b).flatMap(v => { const g = r.filter(x => x[1] === v).map(x => x[0]); return g.length > 1 ? ordena(g) : g; });
  };
  let ordem = ordena([...Array(n).keys()]);
  if (dupla) { const t0 = jogs[ordem[0]].time, a = ordem.filter(j => jogs[j].time === t0), b = ordem.filter(j => jogs[j].time !== t0); ordem = [a[0], b[0], a[1], b[1]]; }
  return {
    modo, dupla, ordem, vez: 0, rodada: 1, fase: 'rolar', iguais: 0, dados: null, carta: null, divida: null, proposta: null, propostas: 0, fim: null, tiros, tit: {}, quebras: 0, n: 0, recusas: {},
    baralho: embaralha([...CARTAS.keys()], rnd),
    jog: jogs.map(({ nome, boneco, robo = false, time = 0 }, j) => ({ nome, boneco, robo, time, grana: INICIAL + EXTRA * ordem.indexOf(j), casa: 0, preso: 0, habeas: 0, falido: 0, f: {} })),
  };
}

export const daVez = s => s.ordem[s.vez];
export const mesmoTime = (s, a, b) => a === b || (s.dupla && s.jog[a].time === s.jog[b].time);
export const grupoCheio = (s, j, g) => GRUPOS[g].every(c => s.tit[c] && mesmoTime(s, s.tit[c].d, j));
export const temCasa = (s, c) => s.tit[c]?.c > 0;
export function aluguel(s, c, soma = 7) {
  const t = s.tit[c], k = CASAS[c]; if (!t || t.h) return 0;
  if (k.c) return k.m * soma * (CIAS.every(x => s.tit[x] && mesmoTime(s, s.tit[x].d, t.d)) ? 2 : 1);
  return k.p * PCT[t.c] * (!t.c && grupoCheio(s, t.d, k.g) ? 2 : 1);
}
export const tabela = c => PCT.map(p => CASAS[c].p * p);
export const patrimonio = (s, j) => s.jog[j].grana + Object.entries(s.tit).reduce((v, [c, t]) => t.d === j ? v + CASAS[c].p * (t.h ? .5 : 1) + (t.c ? t.c * CASA[CASAS[c].g] / 2 : 0) : v, 0);
// constrói no terreno seu em que acabou de cair (s.obra), ou a qualquer hora da sua vez com o grupo de cor completo, por igual
export const podeConstruir = (s, j, c) => { const k = CASAS[c], t = s.tit[c]; return k.g !== undefined && t?.d === j && t.c < 5 && !t.h && s.jog[j].grana >= CASA[k.g] && (s.obra === c || grupoCheio(s, j, k.g) && GRUPOS[k.g].every(x => !s.tit[x].h && s.tit[x].c >= t.c)); };
export const maxObra = (s, j, c) => podeConstruir(s, j, c) ? s.obra === c ? Math.min(5 - s.tit[c].c, Math.floor(s.jog[j].grana / CASA[CASAS[c].g])) : 1 : 0;
export const podeVenderCasa = (s, j, c) => s.tit[c]?.d === j && s.tit[c].c > 0;
export const podeHipotecar = (s, j, c) => s.tit[c]?.d === j && !s.tit[c].h && !s.tit[c].c;
export const resgate = c => CASAS[c].p * 6 / 10;
const vivos = s => s.jog.map((_, i) => i).filter(i => !s.jog[i].falido);

function trocaValida(s, de, p) {
  const { para, dou = [], quero = [], douG = 0, queroG = 0 } = p || {}, ok = v => Number.isFinite(v) && v >= 0 && v <= 1e6 && v * 2 === Math.floor(v * 2);
  if (!Number.isInteger(para) || !s.jog[para] || para === de || s.jog[para].falido) return 'Escolha com quem negociar';
  if (!Array.isArray(dou) || !Array.isArray(quero) || !ok(douG) || !ok(queroG) || (douG && queroG)) return 'Proposta inválida';
  if (!dou.length && !quero.length) return s.dupla && mesmoTime(s, de, para) ? 'Use "Mandar dinheiro"' : 'Escolha ao menos um título';
  if (new Set([...dou, ...quero]).size !== dou.length + quero.length) return 'Proposta inválida';
  if (![...dou, ...quero].every(Number.isInteger)) return 'Proposta inválida';
  if (dou.some(c => s.tit[c]?.d !== de) || quero.some(c => s.tit[c]?.d !== para)) return 'Esse título mudou de dono';
  if ([...dou, ...quero].some(c => temCasa(s, c))) return 'Venda as casas desse lugar antes de negociar';
  if (s.jog[de].grana < douG) return 'Você não tem esse dinheiro';
  if (s.jog[para].grana < queroG) return s.jog[para].nome + ' não tem esse dinheiro';
}

// Uma ação do jogador j. Devolve { erro } ou { ev } (o que a tela deve animar, em ordem).
export function age(s, j, a, rnd) {
  const ev = [], eu = s.jog[j], erro = e => ({ erro: e });
  if (s.fim) return erro('A partida acabou');
  if (!eu || eu.falido) return erro('Você saiu desta partida');
  const v = daVez(s), minha = v === j;

  const recebe = (q, x, m) => { s.jog[q].grana += x; ev.push({ t: 'recebe', j: q, v: x, m }); };
  const transfere = (de, para, x, m) => { s.jog[de].grana -= x; if (para !== null) s.jog[para].grana += x; ev.push({ t: 'paga', j: de, para, v: x, m }); };
  const cobra = (q, x, para, m) => { if (s.jog[q].grana >= x) { transfere(q, para, x, m); return true; } s.fase = 'divida'; s.divida = { v: x, para, m }; ev.push({ t: 'divida', j: q, v: x, para, m }); return false; };
  const prende = q => { s.jog[q].casa = PRESO; s.jog[q].preso = 1; s.iguais = 0; s.fase = 'livre'; ev.push({ t: 'preso', j: q }); };
  const marca = (q, f) => { s.jog[q].f[f] = 1; };
  const cheios = q => { for (let g = 0; g < 8; g++) if (grupoCheio(s, q, g)) for (const p of s.jog.keys()) if (mesmoTime(s, p, q) && GRUPOS[g].some(c => s.tit[c].d === p)) marca(p, 'grupo'); };

  function acaba() {
    const jogando = vivos(s);
    let lideres;
    if (jogando.every(x => mesmoTime(s, x, jogando[0]))) lideres = s.jog.map((_, i) => i).filter(i => mesmoTime(s, i, jogando[0]));
    else if (s.rodada > RODADAS[s.modo]) {
      const val = i => s.dupla ? s.jog.reduce((t, _, k) => mesmoTime(s, i, k) && !s.jog[k].falido ? t + patrimonio(s, k) : t, 0) : patrimonio(s, i), m = Math.max(...jogando.map(val));
      lideres = s.jog.map((_, i) => i).filter(i => (s.dupla || !s.jog[i].falido) && val(i) === m);
    } else return false;
    const resto = s.jog.map((_, i) => i).filter(i => !lideres.includes(i)).sort((a, b) => (s.jog[b].saida || 9) - (s.jog[a].saida || 9) || patrimonio(s, b) - patrimonio(s, a));
    s.fase = 'fim'; s.proposta = s.divida = null; s.fim = { venc: lideres, ordem: [...lideres.sort((a, b) => patrimonio(s, b) - patrimonio(s, a)), ...resto], rodada: Math.min(s.rodada, RODADAS[s.modo]) };
    ev.push({ t: 'fim', venc: s.fim.venc }); return true;
  }
  function proximo() {
    s.iguais = 0; s.carta = null; s.obra = null; s.propostas = 0; s.proposta = null;
    do { s.vez++; if (s.vez >= s.ordem.length) { s.vez = 0; s.rodada++; } } while (s.jog[daVez(s)].falido);
    if (acaba()) return;
    s.fase = 'rolar'; ev.push({ t: 'vez', j: daVez(s) });
  }
  function vendeTudo(q, ate) { // casas primeiro (as mais altas), depois hipotecas (as mais baratas)
    while (s.jog[q].grana < ate) {
      const c = Object.keys(s.tit).map(Number), casa = c.filter(x => podeVenderCasa(s, q, x)).sort((a, b) => s.tit[b].c - s.tit[a].c)[0];
      if (casa !== undefined) { s.tit[casa].c--; s.jog[q].grana += CASA[CASAS[casa].g] / 2; continue; }
      const h = c.filter(x => podeHipotecar(s, q, x)).sort((a, b) => CASAS[a].p - CASAS[b].p)[0];
      if (h === undefined) return false;
      s.tit[h].h = 1; s.jog[q].grana += CASAS[h].p / 2;
    }
    return true;
  }
  function quebra(q) {
    const d = s.divida; vendeTudo(q, Infinity);
    if (d?.para !== null && d?.para !== undefined) { const x = Math.min(d.v, s.jog[q].grana); s.jog[d.para].grana += x; for (const p of s.jog.keys()) if (mesmoTime(s, p, d.para)) marca(p, 'faliu'); }
    for (const c of Object.keys(s.tit)) if (s.tit[c].d === q) delete s.tit[c];
    for (; s.jog[q].habeas; s.jog[q].habeas--) s.baralho.push(HABEAS);
    s.jog[q].grana = 0; s.jog[q].falido = s.rodada; s.jog[q].saida = ++s.quebras; s.divida = null; ev.push({ t: 'faliu', j: q, para: d?.para ?? null });
    if (!acaba() && daVez(s) === q) proximo();
  }
  const quitou = () => { const d = s.divida; if (d && s.jog[v].grana >= d.v) { s.divida = null; transfere(v, d.para, d.v, d.m); s.fase = 'livre'; if (d.anda) anda(v, d.anda); } };

  function cai(j, soma) { // o da vez, que nem sempre é quem agiu (a dupla pode pagar a fiança)
    const eu = s.jog[j], c = eu.casa, k = CASAS[c], t = s.tit[c]; s.fase = 'livre';
    if (c === CADEIA) return prende(j);
    if (c === 4) return cobra(j, 200, null, 'Receita Federal');
    if (c === 38) return recebe(j, 100, 'Restituição');
    if (k.s) {
      const n = s.baralho.shift(), [, x] = CARTAS[n]; s.carta = n; ev.push({ t: 'carta', j, n });
      if (n === HABEAS) { eu.habeas++; return; }
      s.baralho.push(n);
      if (n === CARTAS.length - 1) return prende(j);
      return x > 0 ? recebe(j, x, 'Sorte') : cobra(j, -x, null, 'Revés');
    }
    if (!k.p) return;
    if (!t) { if (eu.grana >= k.p) s.fase = 'comprar'; return; }
    if (t.d === j && k.g !== undefined && !t.h && t.c < 5) s.obra = c;
    if (mesmoTime(s, t.d, j) || t.h) return;
    cobra(j, aluguel(s, c, soma), t.d, 'Aluguel');
  }
  function anda(j, n) { const eu = s.jog[j], de = eu.casa; eu.casa = (de + n) % 40; ev.push({ t: 'anda', j, de, n }); if (de + n >= 40) recebe(j, VOLTA, 'Início'); cai(j, n); }

  switch (a?.t) {
    case 'rolar': {
      if (!minha || s.fase !== 'rolar') return erro('Não é hora de jogar os dados');
      if (s.proposta) return erro('Espere a resposta da proposta');
      const x = dado(rnd), y = dado(rnd); s.dados = [x, y]; s.carta = null; s.obra = null; ev.push({ t: 'dados', j, d: s.dados });
      if (eu.preso) {
        if (x === y) { eu.preso = 0; ev.push({ t: 'solto', j }); anda(j, x + y); break; }
        if (eu.preso++ < 3) { s.fase = 'livre'; break; }
        eu.preso = 0; ev.push({ t: 'solto', j });
        if (cobra(j, FIANCA, null, 'Fiança')) anda(j, x + y); else s.divida.anda = x + y;
        break;
      }
      if (x === y) { if (++s.iguais === 3) { prende(j); break; } } else s.iguais = 0;
      anda(j, x + y); break;
    }
    case 'fianca': case 'habeas':
      if (!minha || s.fase !== 'rolar' || !eu.preso) return erro('Você não está na Detenção');
      if (a.t === 'habeas') { if (!eu.habeas) return erro('Você não tem Habeas Corpus'); eu.habeas--; s.baralho.push(HABEAS); }
      else { if (eu.grana < FIANCA) return erro('Falta dinheiro para a fiança'); transfere(j, null, FIANCA, 'Fiança'); }
      eu.preso = 0; ev.push({ t: 'solto', j }); break;
    case 'comprar': {
      const c = eu.casa; if (!minha || s.fase !== 'comprar') return erro('Não dá para comprar agora');
      if (eu.grana < CASAS[c].p) return erro('Falta dinheiro');
      eu.grana -= CASAS[c].p; s.tit[c] = { d: j, c: 0, h: 0 }; s.fase = 'livre'; ev.push({ t: 'compra', j, c }); cheios(j); break;
    }
    case 'naoComprar': if (!minha || s.fase !== 'comprar') return erro('Não dá agora'); s.fase = 'livre'; break;
    case 'passar':
      if (!minha || s.fase !== 'livre') return erro('Ainda não dá para passar a vez');
      if (s.proposta) return erro('Espere a resposta da proposta');
      if (s.iguais && !eu.preso) { s.fase = 'rolar'; s.carta = null; ev.push({ t: 'denovo', j }); } else proximo();
      break;
    case 'construir': case 'venderCasa': case 'hipotecar': case 'resgatar': {
      const c = Number.isInteger(a.c) ? a.c : -1, t = s.tit[c], divida = s.fase === 'divida';
      if (!minha || !['rolar', 'livre', 'divida', 'comprar'].includes(s.fase)) return erro('Espere a sua vez');
      if (s.proposta) return erro('Espere a resposta da proposta');
      if (!Number.isInteger(c) || t?.d !== j) return erro('Esse lugar não é seu');
      if (a.t === 'construir') { const q = a.q ?? 1; if (divida || !Number.isInteger(q) || q < 1 || q > maxObra(s, j, c)) return erro('Não dá para construir aqui agora'); t.c += q; eu.grana -= q * CASA[CASAS[c].g]; if (t.c === 5) marca(j, 'hotel'); }
      if (a.t === 'venderCasa') { if (!podeVenderCasa(s, j, c)) return erro('Não há casa para vender aqui'); t.c--; eu.grana += CASA[CASAS[c].g] / 2; }
      if (a.t === 'hipotecar') { if (!podeHipotecar(s, j, c)) return erro('Venda as casas desse lugar antes'); t.h = 1; eu.grana += CASAS[c].p / 2; }
      if (a.t === 'resgatar') { if (divida || !t.h) return erro('Não dá para resgatar agora'); if (eu.grana < resgate(c)) return erro('Falta dinheiro'); eu.grana -= resgate(c); t.h = 0; }
      ev.push({ t: a.t, j, c, n: t.c, q: a.q ?? 1 }); if (divida) quitou(); break;
    }
    case 'resolver': // vende e hipoteca sozinho; se não der, vai à falência
      if (!minha || s.fase !== 'divida') return erro('Você não tem dívida');
      if (vendeTudo(j, s.divida.v)) { ev.push({ t: 'vendeu', j }); quitou(); } else quebra(j);
      break;
    case 'mandar': {
      const { para, v: x } = a;
      if (s.proposta) return erro('Espere a resposta da proposta');
      if (!s.dupla || para === j || !Number.isInteger(para) || !s.jog[para] || !mesmoTime(s, j, para) || s.jog[para].falido) return erro('Só dá para mandar dinheiro à sua dupla');
      if (!minha && !(s.fase === 'divida' && v === para)) return erro('Espere a sua vez');
      if (!Number.isFinite(x) || x <= 0 || x * 2 !== Math.floor(x * 2) || x > eu.grana || (minha && s.fase === 'divida')) return erro('Valor inválido');
      transfere(j, para, x, 'Ajuda'); if (v === para) quitou(); break;
    }
    case 'propor': {
      if (!minha || !['rolar', 'livre'].includes(s.fase)) return erro('Negocie na sua vez');
      if (s.proposta) return erro('Já existe uma proposta aberta');
      if (s.propostas >= 3) return erro('No máximo 3 propostas por vez');
      const e = trocaValida(s, j, a.p); if (e) return erro(e);
      const { para, dou = [], quero = [], douG = 0, queroG = 0 } = a.p; s.proposta = { de: j, para, dou: [...dou], quero: [...quero], douG, queroG }; s.propostas++; ev.push({ t: 'proposta', ...s.proposta }); break;
    }
    case 'aceitar': case 'recusar': {
      const p = s.proposta; if (!p || (a.t === 'aceitar' ? p.para !== j : p.para !== j && p.de !== j)) return erro('Essa proposta não existe mais');
      s.proposta = null;
      if (a.t === 'recusar') { for (const c of p.quero) s.recusas[p.de + '-' + c] = s.rodada; ev.push({ t: 'recusou', j: p.para, de: p.de }); break; }
      const e = trocaValida(s, p.de, p); if (e) { ev.push({ t: 'recusou', j: p.para, de: p.de }); break; }
      for (const c of p.dou) s.tit[c].d = p.para; for (const c of p.quero) s.tit[c].d = p.de;
      s.jog[p.de].grana += p.queroG - p.douG; s.jog[p.para].grana += p.douG - p.queroG; ev.push({ t: 'trocou', ...p }); cheios(p.de); cheios(p.para); break;
    }
    default: return erro('Ação desconhecida');
  }
  s.n++; return { ev };
}

/* ---------- robô ---------- */
const falta = (s, j) => GRUPOS.flatMap(l => { const m = l.filter(c => !s.tit[c] || !mesmoTime(s, s.tit[c].d, j)); return m.length === 1 && s.tit[m[0]] && l.length > 1 ? m : []; });
const vale = (s, j, c) => CASAS[c].p * (s.tit[c].h ? .5 : 1) * (falta(s, j).includes(c) ? 2.4 : CASAS[c].g !== undefined && grupoCheio(s, j, CASAS[c].g) ? 2.6 : 1);
// diz o que o robô faria agora, ou null se não é com ele
export function robo(s, j) {
  const eu = s.jog[j]; if (s.fim || eu.falido) return null;
  const p = s.proposta;
  if (p) {
    if (p.para !== j) return null;
    const ganho = p.dou.reduce((v, c) => v + vale(s, j, c), p.douG), perco = p.quero.reduce((v, c) => v + vale(s, j, c) * (falta(s, p.de).includes(c) && !mesmoTime(s, j, p.de) ? 2 : 1), p.queroG);
    return { t: mesmoTime(s, j, p.de) || ganho >= perco * 1.05 ? 'aceitar' : 'recusar' };
  }
  if (daVez(s) !== j) { // ajuda a dupla que não consegue pagar
    const v = daVez(s), d = s.divida; if (s.fase === 'divida' && s.dupla && mesmoTime(s, j, v)) { const x = d.v - s.jog[v].grana; if (x > 0 && eu.grana >= x + 150) return { t: 'mandar', para: v, v: x }; } return null;
  }
  if (s.fase === 'divida') return { t: 'resolver' };
  if (s.fase === 'comprar') return { t: eu.grana >= CASAS[eu.casa].p + 100 || CASAS[eu.casa].g !== undefined && GRUPOS[CASAS[eu.casa].g].every(c => c === eu.casa || s.tit[c] && mesmoTime(s, s.tit[c].d, j)) ? 'comprar' : 'naoComprar' };
  const meus = Object.keys(s.tit).map(Number).filter(c => s.tit[c].d === j);
  const h = meus.filter(c => s.tit[c].h && eu.grana > resgate(c) + 300).sort((a, b) => CASAS[b].p - CASAS[a].p)[0]; if (h !== undefined) return { t: 'resgatar', c: h };
  const b = meus.filter(c => podeConstruir(s, j, c) && eu.grana >= CASA[CASAS[c].g] + 250).sort((a, z) => CASAS[z].p - CASAS[a].p)[0]; if (b !== undefined) return { t: 'construir', c: b, q: Math.min(maxObra(s, j, b), Math.floor((eu.grana - 250) / CASA[CASAS[b].g])) };
  if (s.fase === 'rolar') {
    if (eu.preso) { if (eu.habeas) return { t: 'habeas' }; if (eu.grana > 600 && Object.keys(s.tit).length < 20) return { t: 'fianca' }; }
    if (!s.propostas && s.iguais === 0) for (const c of falta(s, j)) {
      const o = s.tit[c].d; if (s.jog[o].falido || temCasa(s, c) || mesmoTime(s, o, j) || s.rodada - (s.recusas[j + '-' + c] ?? -9) < 6) continue; // recusado há pouco: não insiste
      const w = falta(s, o).find(x => s.tit[x].d === j && !temCasa(s, x) && CASAS[x].g !== CASAS[c].g), d = w === undefined ? 0 : CASAS[c].p - CASAS[w].p;
      if (w !== undefined && (d <= 0 ? s.jog[o].grana >= -d : eu.grana >= d)) return { t: 'propor', p: { para: o, dou: [w], quero: [c], douG: Math.max(0, d), queroG: Math.max(0, -d) } };
      const x = Math.round(CASAS[c].p * 2.5); if (eu.grana >= x + 200) return { t: 'propor', p: { para: o, dou: [], quero: [c], douG: x, queroG: 0 } };
    }
    return { t: 'rolar' };
  }
  return { t: 'passar' };
}

/* ---------- XP e níveis ---------- */
export const MULT = s => (s.modo === 'rapido' ? .7 : 1) * (s.dupla ? 1.1 : s.modo === 'completo' ? 1.4 : 1);
export function xp(s, j, soRobos = false) {
  const p = s.jog[j], venc = s.fim.venc.includes(j), base = p.falido && p.falido < 10 ? 0 : 100, lugar = s.dupla ? (venc ? 50 : 15) : venc ? 50 : [50, 30, 15, 0][s.fim.ordem.indexOf(j)], feitos = 10 * Object.keys(p.f).length;
  return { base, lugar, feitos, mult: MULT(s) * (soRobos ? .5 : 1), total: Math.round((base + lugar + feitos) * MULT(s) * (soRobos ? .5 : 1)) };
}
export const xpDoNivel = n => (n - 1) * 100 + 5 * (n - 1) * (n - 2) / 2;
export const nivel = x => { let n = 1; while (n < 50 && x >= xpDoNivel(n + 1)) n++; return n; };

// o robô que cobre uma pessoa ausente não negocia nem dá dinheiro dela
export const noLugarDeGente = a => a.t === 'mandar' ? null : a.t === 'propor' ? { t: 'rolar' } : a.t === 'aceitar' ? { t: 'recusar' } : a;
// quanto dura, em ms, a animação dos acontecimentos (o robô e o relógio esperam por ela)
const DURA = { dados: 1500, carta: 4500, recebe: 900, paga: 900, compra: 1000, preso: 1100, trocou: 1200, faliu: 1800, vez: 300, denovo: 300 };
export const duracao = (s, ev = []) => ev.reduce((t, e) => t + (e.t === 'anda' ? tempoAnda(BONECOS.find(b => b.k === s.jog[e.j].boneco).e, e.n) : DURA[e.t] || 500), 0);
