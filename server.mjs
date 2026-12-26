// Cajueiro Imobiliário: arquivos do app, contas, salas e partidas. O servidor sorteia, confere e transmite.
import http from 'node:http';
import crypto from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { readdir, readFile } from 'node:fs/promises';
import { extname } from 'node:path';
import { WebSocketServer } from 'ws';
import { q, tx, pool } from './lib/db.mjs';
import { rotas, rotasEu, quem, publico } from './lib/conta.mjs';
import { novoJogo, age, robo, daVez, xp, nivel, duracao, noLugarDeGente } from './public/regras.js';
import { BONECOS } from './public/dados.js';

const { PORT = 80 } = process.env, T = Number(process.env.VELOCIDADE) || 1; // VELOCIDADE: só no teste, encurta as esperas
const sorte = () => crypto.randomInt(2 ** 32) / 2 ** 32;

/* ---------- arquivos (na memória: são poucos MB) ---------- */
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' }, PUB = new URL('./public/', import.meta.url).pathname;
const arquivos = new Map(await Promise.all((await readdir(PUB, { recursive: true, withFileTypes: true })).filter(f => f.isFile()).map(async f => {
  const cam = `${f.parentPath}/${f.name}`.replace(/\/+/g, '/'), url = '/' + cam.slice(PUB.length), ext = extname(cam), corpo = await readFile(cam), fixo = /^\/(m|lugares|vendor|fonts|icons)\//.test(url);
  return [url, { corpo, gz: /js|css|json|html|svg|manifest/.test(ext) ? gzipSync(corpo) : null, h: { 'content-type': TIPOS[ext] || 'application/octet-stream', 'cache-control': fixo ? 'public, max-age=604800' : 'no-cache', etag: `"${crypto.createHash('sha1').update(corpo).digest('base64url')}"`, vary: 'accept-encoding' } }];
})));
const SEGURO = { 'x-content-type-options': 'nosniff', 'x-frame-options': 'DENY', 'referrer-policy': 'strict-origin-when-cross-origin' };
const json = (res, code, o) => { res.writeHead(code, { 'content-type': 'application/json', 'cache-control': 'no-store', ...SEGURO }); res.end(JSON.stringify(o)); };
const corpo = async (req, max = 1e4) => { let d = ''; for await (const p of req) { d += p; if (d.length > max) throw { http: 413 }; } try { const o = JSON.parse(d || '{}'); return o && typeof o === 'object' ? o : {}; } catch { throw { http: 400 }; } };
const server = http.createServer(async (req, res) => {
  try {
    const rota = req.url.split('?')[0];
    if (rota === '/health') return json(res, 200, { ok: true });
    if (/^\/foto\/[0-9a-f-]{36}$/.test(rota)) { const { rows: [f] } = await q('select imagem from fotos where id::text = $1', [rota.slice(6)]); if (!f) return json(res, 404, { erro: 'Foto não encontrada' }); res.writeHead(200, { ...SEGURO, 'content-type': 'image/jpeg', 'content-security-policy': "default-src 'none'", 'cache-control': 'private, max-age=86400' }); return res.end(f.imagem); }
    if (rota.startsWith('/api/')) {
      const k = `${req.method} ${rota}`, ip = req.headers['x-forwarded-for']?.split(',')[0].trim() || req.socket.remoteAddress, b = req.method === 'POST' ? await corpo(req, rota === '/api/perfil' ? 9e4 : 1e4) : {};
      if (Object.hasOwn(rotas, k)) return json(res, ...await rotas[k](b, ip));
      const eu = await quem(req.headers.authorization?.replace('Bearer ', ''));
      if (!eu) return json(res, 401, { erro: 'Entre de novo' });
      if (Object.hasOwn(rotasEu, k)) return json(res, ...await rotasEu[k](b, eu));
      if (k === 'GET /api/admin/resumo') { if (!eu.admin) return json(res, 403, { erro: 'Só o Administrador Master' }); const { rows: [r] } = await q('select (select count(*) from usuarios)::int jogadores, (select count(*) from partidas)::int partidas'); return json(res, 200, { ...r, salas: salas.size, online: conexoes.size }); }
      return json(res, 404, { erro: 'Rota não encontrada' });
    }
    const a = arquivos.get(rota === '/' ? '/index.html' : rota), f = a || arquivos.get('/404.html');
    if (a && req.headers['if-none-match'] === a.h.etag) { res.writeHead(304, a.h); return res.end(); }
    const gz = f.gz && /gzip/.test(req.headers['accept-encoding'] || '');
    res.writeHead(a ? 200 : 404, { ...f.h, ...SEGURO, ...(gz && { 'content-encoding': 'gzip' }) }); res.end(gz ? f.gz : f.corpo);
  } catch (e) { if (e?.http) return json(res, e.http, { erro: 'Pedido inválido' }); console.error(e); if (!res.headersSent) json(res, 500, { erro: 'O servidor tropeçou. Tente de novo.' }); }
});

/* ---------- salas ---------- */
// shortcut: um processo só, salas na memória com cópia no banco a cada vez. Passar para dois processos pede outra solução.
const salas = new Map(), ondeEsta = new Map(), conexoes = new Map(), relogio = new Map(), fila = new Map();
const novoCodigo = () => { let c; do c = Array.from({ length: 4 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ'[crypto.randomInt(24)]).join(''); while (salas.has(c)); return c; };
const NOMES = ['Seu Zeca', 'Dona Zefa', 'Bastião'];
const online = id => conexoes.has(id), naSala = s => s.fase === 'jogo' || s.fase === 'fim' ? s.lug.filter(l => l.id && !l.saiu).map(l => l.id) : s.gente.map(g => g.id);
const manda = (ws, o) => ws?.readyState === 1 && ws.send(JSON.stringify(o)), falha = (ws, erro) => manda(ws, { t: 'erro', erro });

function vista(s) { // o que todos podem ver: sem a ordem do baralho
  const { baralho, ...jogo } = s.jogo || {};
  return { codigo: s.codigo, dono: s.dono, fase: s.fase, modo: s.modo, dupla: s.dupla, robos: s.robos, gente: s.gente.map(g => ({ ...g, online: online(g.id) })), escolhas: s.escolhas, resta: s.limite ? Math.max(0, s.limite - Date.now()) : null,
    lug: s.lug?.map(l => ({ ...l, online: l.id ? online(l.id) : true })), jogo: s.jogo ? jogo : null, premios: s.premios };
}
function avisa(s, ev) { const m = JSON.stringify({ t: 'sala', sala: vista(s), ev }); for (const id of naSala(s)) { const w = conexoes.get(id); if (w?.readyState === 1) w.send(m); } }
function salva(s) { // em fila por sala, para uma gravação velha nunca passar por cima da nova
  const e = JSON.stringify(s); return fila.set(s.codigo, (fila.get(s.codigo) || Promise.resolve()).then(() => salas.get(s.codigo) === s && s.fase === 'jogo' && q('insert into salas (codigo, estado) values ($1, $2) on conflict (codigo) do update set estado = excluded.estado, atualizada_em = now()', [s.codigo, e])).catch(x => console.error('Sala não salva:', x.message))).get(s.codigo);
}
function apaga(s) { clearTimeout(relogio.get(s.codigo)); relogio.delete(s.codigo); fila.delete(s.codigo); salas.delete(s.codigo); for (const id of naSala(s)) if (ondeEsta.get(id) === s.codigo) ondeEsta.delete(id); q('delete from salas where codigo = $1', [s.codigo]).catch(() => {}); }

const guiado = l => !l.id || l.auto || l.saiu;

// Quem joga agora: robô (depois das animações) ou pessoa, com relógio. Sem ninguém online, a partida dorme.
function agenda(s) {
  clearTimeout(relogio.get(s.codigo)); const em = (ms, f) => relogio.set(s.codigo, setTimeout(() => { if (salas.get(s.codigo) !== s) return; try { f(); } catch (e) { console.error(e); } }, Math.max(20, ms)));
  if (!naSala(s).some(online)) { s.pausa ??= Date.now(); return; }
  if (s.pausa) { const d = Date.now() - s.pausa; if (s.limite) s.limite += d; s.pausa = null; }
  if (s.fase === 'escolha') return em(s.limite - Date.now(), () => comeca(s));
  if (s.fase !== 'jogo') return;
  const espera = (s.livre || 0) - Date.now();
  for (let j = 0; j < s.lug.length; j++) if (guiado(s.lug[j])) {
    let a = robo(s.jogo, j); if (!a) continue;
    if (s.lug[j].id && !(a = noLugarDeGente(a))) continue;
    return em(Math.max(0, espera) + 900 * T, () => joga(s, j, a));
  }
  const j = s.jogo.proposta ? s.jogo.proposta.para : daVez(s.jogo);
  em(s.limite - Date.now(), () => { s.lug[j].auto = true; avisa(s); agenda(s); });
}
function joga(s, j, a) {
  const copia = structuredClone(s.jogo), chave = g => [g.vez, g.rodada, g.fase, !!g.proposta, g.iguais].join(), antes = chave(copia), { erro, ev } = age(copia, j, a, sorte); // na cópia: se algo falhar, a partida não fica pela metade
  if (erro) return erro;
  s.jogo = copia; s.livre = Math.max(Date.now(), Math.min(s.livre || 0, Date.now() + 2e4)) + duracao(copia, ev) * T;
  if (chave(copia) !== antes) s.limite = s.livre + (copia.proposta ? 3e4 : 4.5e4) * T; else s.limite = Math.max(s.limite, Date.now() + 15e3 * T); // construir ou hipotecar não renova o tempo todo
  if (copia.fim) { s.fase = 'fim'; s.limite = null; premia(s); } else if (ev.some(e => e.t === 'vez')) salva(s);
  avisa(s, ev); agenda(s);
}
async function premia(s, vez = 0) {
  const g = s.jogo, soRobos = s.lug.filter(l => l.id).length < 2;
  const linhas = s.lug.map((l, j) => ({ l, j, p: xp(g, j, soRobos), fora: l.saiu || (!g.jog[j].falido && l.auto && !online(l.id)) })); // abandono: saiu, ou estava fora com o robô no lugar
  try {
    const premios = await tx(async c => {
      const novo = await c.query('insert into partidas (id, modo, dupla, rodada) values ($1, $2, $3, $4) on conflict do nothing', [s.id, s.modo, s.dupla, g.fim.rodada]); if (!novo.rowCount) return null;
      const r = [];
      for (const { l, j, p, fora } of linhas) {
        const total = l.id && !fora ? p.total : 0; await c.query('insert into participacoes (partida_id, lugar, usuario_id, boneco, venceu, xp) values ($1, $2, (select id from usuarios where id = $3), $4, $5, $6)', [s.id, j + 1, l.id, g.jog[j].boneco, g.fim.venc.includes(j), total]);
        if (l.id) { const { rows: [u] } = await c.query('update usuarios set xp = xp + $2 where id = $1 returning xp', [l.id, total]); r[j] = u && { ...p, total, fora: !!fora, antes: u.xp - total, depois: u.xp }; }
      }
      await c.query('delete from salas where codigo = $1', [s.codigo]); return r;
    });
    if (premios) { s.premios = premios; for (const [j, l] of s.lug.entries()) { const p = s.gente.find(x => x.id === l.id); if (p && premios[j]) p.nivel = nivel(premios[j].depois); } avisa(s); }
  } catch (e) { console.error('XP não gravado:', e.message); if (vez < 5) setTimeout(() => premia(s, vez + 1), 5e3); }
}
const embaralha = l => { for (let i = l.length; i-- > 1;) { const j = crypto.randomInt(i + 1); [l[i], l[j]] = [l[j], l[i]]; } return l; };
function comeca(s) {
  if (s.fase !== 'escolha') return;
  const usados = new Set(Object.values(s.escolhas)), sobra = n => { const b = embaralha(BONECOS.filter(b => b.nv <= n && !usados.has(b.k)))[0]; usados.add(b.k); return b.k; };
  const total = s.gente.length + s.robos; let gente = s.gente.map(g => ({ id: g.id, nome: g.nome, foto: g.foto, time: g.time, boneco: s.escolhas[g.id] || sobra(g.nivel), enf: g.enf })), livre = [0, 1].map(t => 2 - gente.filter(g => g.time === t).length);
  if (s.dupla) for (const g of gente) if (g.time === null) { g.time = livre[0] >= livre[1] ? 0 : 1; livre[g.time]--; }
  while (gente.length < total) { const time = s.dupla ? (livre[0] > 0 ? 0 : 1) : 0; livre[time]--; gente.push({ id: null, nome: NOMES[gente.filter(g => !g.id).length], time, boneco: sobra(28), enf: [] }); }
  s.id = crypto.randomUUID(); s.lug = gente.map(g => ({ id: g.id, nome: g.nome, foto: g.foto, auto: false, saiu: false, enf: g.enf || [] })); s.premios = null;
  s.jogo = novoJogo({ modo: s.modo, dupla: s.dupla, jogs: gente.map(g => ({ nome: g.nome, boneco: g.boneco, robo: !g.id, time: g.time ?? 0 })) }, sorte);
  s.fase = 'jogo'; s.livre = Date.now() + 5000 * T; s.limite = s.livre + 4.5e4 * T; salva(s); avisa(s, [{ t: 'comeca' }]); agenda(s);
}
function sai(id) {
  const s = salas.get(ondeEsta.get(id)); ondeEsta.delete(id); if (!s) return;
  s.gente = s.gente.filter(g => g.id !== id);
  if (s.lug) { const j = s.lug.findIndex(l => l.id === id); if (j >= 0) s.lug[j].saiu = !s.jogo?.jog[j].falido || s.lug[j].saiu; }
  delete s.escolhas?.[id];
  if (!s.gente.length) return s.fase === 'fim' && !s.premios ? setTimeout(() => apaga(s), 3e4) : apaga(s);
  if (s.dono === id) s.dono = (s.gente.find(g => online(g.id)) || s.gente[0]).id;
  if (s.fase === 'escolha' && s.gente.length + s.robos < (s.dupla ? 4 : 2)) s.robos = s.dupla ? 4 - s.gente.length : 1;
  avisa(s); agenda(s);
}
const ENF = { madeira: 30, dourado: 33, renda: 35, hotel: 45 };

async function trata(eu, ws, m) {
  const s = salas.get(ondeEsta.get(eu.id)), g = s?.gente.find(x => x.id === eu.id), n = nivel(eu.xp);
  if (m.t === 'criar' || m.t === 'entrar') {
    const alvo = m.t === 'entrar' ? salas.get(String(m.codigo ?? '').slice(0, 4).toUpperCase()) : null;
    if (m.t === 'entrar') { if (!alvo) return falha(ws, 'Não achei essa sala. Confira o código.'); if (alvo === s) return avisa(s); if (alvo.fase !== 'espera') return falha(ws, 'Essa partida já começou'); if (alvo.gente.length >= 4) return falha(ws, 'A sala está cheia: são até 4 pessoas'); }
    if (s) { if (s.fase === 'jogo' && !s.jogo.jog[s.lug.findIndex(l => l.id === eu.id)]?.falido) return falha(ws, 'Você está numa partida. Saia dela primeiro.'); sai(eu.id); }
    const { xp: x, nome, foto } = (await q('select xp, coalesce(apelido, usuario) nome, foto from usuarios where id = $1', [eu.id])).rows[0], eu2 = { id: eu.id, nome, foto, nivel: nivel(x), time: null }; eu.xp = x;
    const sala = alvo || { codigo: novoCodigo(), dono: eu.id, fase: 'espera', modo: 'rapido', dupla: false, robos: 0, gente: [], escolhas: {}, lug: null, jogo: null, premios: null, limite: null, vistaEm: Date.now() };
    if (salas.get(ondeEsta.get(eu.id)) || (alvo && (salas.get(alvo.codigo) !== alvo || alvo.fase !== 'espera' || alvo.gente.length >= 4))) return falha(ws, 'A sala mudou. Tente de novo.'); // mudou durante a consulta
    sala.gente.push(eu2); sala.robos = Math.min(sala.robos, 4 - sala.gente.length); if (sala.dupla) sala.robos = 4 - sala.gente.length;
    salas.set(sala.codigo, sala); ondeEsta.set(eu.id, sala.codigo); return avisa(sala);
  }
  if (m.t === 'oi') return s ? avisa(s) : manda(ws, { t: 'sala', sala: null }); // voltou do treino: só quer saber onde está
  if (!s) return falha(ws, 'Você não está numa sala');
  if (m.t === 'sair') { sai(eu.id); return manda(ws, { t: 'sala', sala: null }); }
  if (m.t === 'frase') { if (!Number.isInteger(m.n) || m.n < 0 || m.n > 11 || Date.now() - (ws.frase || 0) < 1500) return; ws.frase = Date.now(); for (const id of naSala(s)) manda(conexoes.get(id), { t: 'frase', id: eu.id, n: m.n }); return; }
  if (m.t === 'jogar') {
    const j = s.lug?.findIndex(l => l.id === eu.id && !l.saiu); if (s.fase !== 'jogo' || !(j >= 0)) return;
    if (m.n !== s.jogo.n) return avisa(s); // toque atrasado ou repetido: a mesa já mudou, só mostra como está
    s.lug[j].auto = false; const e = joga(s, j, m.a && typeof m.a === 'object' ? m.a : {}); if (e) { falha(ws, e); avisa(s); agenda(s); } return;
  }
  if (m.t === 'voltei') { const l = s.lug?.find(l => l.id === eu.id); if (s.fase === 'jogo' && l?.auto) { l.auto = false; s.limite = Math.max(s.limite, Date.now() + 3e4 * T); avisa(s); agenda(s); } return; }
  if (m.t === 'boneco') {
    if (s.fase !== 'escolha') return; const b = BONECOS.find(b => b.k === m.k);
    if (!b || b.nv > g.nivel) return falha(ws, 'Esse boneco ainda está fechado para você');
    if (Object.entries(s.escolhas).some(([id, k]) => k === b.k && +id !== eu.id)) return falha(ws, 'Alguém já ficou com esse');
    s.escolhas[eu.id] = b.k; g.enf = Array.isArray(m.enf) ? Object.keys(ENF).filter(e => m.enf.includes(e) && g.nivel >= ENF[e]) : [];
    return s.gente.every(x => s.escolhas[x.id]) ? comeca(s) : avisa(s);
  }
  if (m.t === 'time') { if (s.fase !== 'espera' || !s.dupla || ![0, 1].includes(m.time)) return; if (g.time !== m.time && s.gente.filter(x => x.time === m.time).length >= 2) return falha(ws, 'Essa dupla já está completa'); g.time = m.time; return avisa(s); }
  // daqui para baixo, só quem manda na sala
  if (s.dono !== eu.id) return falha(ws, 'Só quem criou a sala pode fazer isso');
  if (m.t === 'denovo' && s.fase === 'fim') { s.fase = 'espera'; s.jogo = s.lug = s.premios = null; s.escolhas = {}; if (s.dupla) s.robos = 4 - s.gente.length; else s.robos = Math.min(s.robos, 4 - s.gente.length); return avisa(s); }
  if (s.fase !== 'espera') return;
  if (m.t === 'config') { if (m.modo === 'rapido' || m.modo === 'completo') s.modo = m.modo; if (typeof m.dupla === 'boolean' && m.dupla !== s.dupla) { s.dupla = m.dupla; s.robos = m.dupla ? 4 - s.gente.length : 0; s.gente.forEach(x => x.time = null); } if (!s.dupla && Number.isInteger(m.robos)) s.robos = Math.max(0, Math.min(4 - s.gente.length, m.robos)); return avisa(s); }
  if (m.t === 'sortear' && s.dupla) { const t = embaralha([0, 0, 1, 1]); s.gente.forEach((x, i) => x.time = t[i]); return avisa(s); }
  if (m.t === 'escolher') { if (s.gente.length + s.robos < 2) return falha(ws, 'Chame alguém ou ponha um robô'); s.fase = 'escolha'; s.escolhas = {}; s.limite = Date.now() + 3e4 * T; avisa(s); return agenda(s); }
}

const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 4096 });
wss.on('connection', ws => {
  let eu = null, msgs = [], vez = Promise.resolve(); ws.vivo = true; ws.on('pong', () => ws.vivo = true); ws.on('error', () => {});
  const semLogin = setTimeout(() => ws.close(4001, 'login'), 1e4);
  ws.on('message', d => {
    const agora = Date.now(); msgs = msgs.filter(t => agora - t < 5000); if (msgs.push(agora) > 40 / T) return ws.close(4008, 'rápido demais');
    let m; try { m = JSON.parse(d); } catch { return; } if (!m || typeof m !== 'object') return;
    vez = vez.then(async () => {
      if (eu) return conexoes.get(eu.id) === ws && trata(eu, ws, m);
      if (m.t !== 'oi') return; const u = await quem(m.token); clearTimeout(semLogin); if (!u) return ws.close(4001, 'login'); if (ws.readyState !== 1) return;
      eu = u; conexoes.get(eu.id)?.close(4002, 'outra aba'); conexoes.set(eu.id, ws); manda(ws, { t: 'eu', eu: publico(u) });
      const s = salas.get(ondeEsta.get(eu.id)); if (!s) return manda(ws, { t: 'sala', sala: null });
      avisa(s); agenda(s);
    }).catch(e => { console.error(e); falha(ws, 'O servidor tropeçou. Tente de novo.'); });
  });
  ws.on('close', () => { clearTimeout(semLogin); if (!eu || conexoes.get(eu.id) !== ws) return; conexoes.delete(eu.id); const s = salas.get(ondeEsta.get(eu.id)); if (s) { avisa(s); agenda(s); } });
});
setInterval(() => { // conexão morta cai; sala sem ninguém há 30 min é apagada
  for (const w of wss.clients) { if (!w.vivo) { w.terminate(); continue; } w.vivo = false; w.ping(); }
  for (const s of salas.values()) if (naSala(s).some(online)) s.vistaEm = Date.now(); else if (Date.now() - s.vistaEm > 18e5) apaga(s);
}, 3e4).unref();

// partidas que estavam em andamento quando o servidor parou
await q("delete from salas where atualizada_em < now() - interval '2 hours'");
for (const { estado: s } of (await q('select estado from salas')).rows) { s.vistaEm = Date.now(); s.pausa ??= Date.now(); s.livre = 0; salas.set(s.codigo, s); for (const id of naSala(s)) ondeEsta.set(id, s.codigo); }
for (const sinal of ['SIGTERM', 'SIGINT']) process.on(sinal, async () => { await Promise.all([...salas.values()].filter(s => s.fase === 'jogo').map(salva)); await pool.end().catch(() => {}); process.exit(0); });
server.listen(PORT, () => console.log('Cajueiro Imobiliário no ar na porta', PORT));
