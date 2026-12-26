// Ponta a ponta com servidor de verdade. Só banco local: DATABASE_URL=postgres://postgres@localhost:5455/postgres node test/online.mjs
import assert from 'node:assert';
import http from 'node:http';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import WebSocket from 'ws';
import pg from 'pg';
import { robo } from '../public/regras.js';
assert.match(process.env.DATABASE_URL ?? '', /@(localhost|127\.0\.0\.1)[:/]/, 'Só roda em banco local.');
const db = new pg.Client(process.env.DATABASE_URL); await db.connect(); await db.query('drop schema if exists cajueiro_teste cascade');
const PORT = 3997, U = `http://localhost:${PORT}`, dorme = ms => new Promise(r => setTimeout(r, ms)), chave = 'segredo-de-teste';
const google = http.createServer((q, r) => { const t = new URL(q.url, U).searchParams.get('id_token'); r.end(t === 'ruim' ? '{}' : t); }).listen(4012);
let srv; const sobe = v => new Promise(ok => { srv = spawn('node', ['server.mjs'], { env: { ...process.env, DATABASE_SSL: 'false', DB_SCHEMA: 'cajueiro_teste', PORT, SESSION_SECRET: chave, ADMIN_EMAIL: 'chefe@teste.com', GOOGLE_CLIENT_ID: 'cid', GOOGLE_TOKENINFO_URL: 'http://localhost:4012/', VELOCIDADE: String(v) }, stdio: ['ignore', 'pipe', 'inherit'] }); srv.stdout.on('data', d => String(d).includes('no ar') && ok()); });
const post = async (r, b, t, ip) => { const x = await fetch(U + r, { method: 'POST', headers: { 'x-forwarded-for': ip || crypto.randomUUID(), ...(t && { authorization: 'Bearer ' + t }) }, body: JSON.stringify(b) }); return [x.status, await x.json()]; };
const liga = token => new Promise(ok => { const w = new WebSocket(`ws://localhost:${PORT}/ws`); w.erros = []; w.on('open', () => w.send(JSON.stringify({ t: 'oi', token }))); w.on('message', d => { const m = JSON.parse(d); if (m.t === 'erro') w.erros.push(m.erro); if (m.t === 'frase') w.frase = m.n; if (m.t === 'sala') { w.s = m.sala; w.muda?.(w); ok(w); } }); w.on('close', c => { w.fim = c; ok(w); }); });
const m = (w, o) => w.send(JSON.stringify(o)), ate = async (f, q, ms = 8000) => { const t = Date.now(); while (!f()) { if (Date.now() - t > ms) throw new Error('demorou: ' + q); await dorme(10); } };
try {
  await sobe(.002);
  assert.equal((await fetch(U + '/health')).status, 200); assert.equal((await fetch(U + '/x')).status, 404); assert.equal((await fetch(U + '/../server.mjs')).status, 404); assert.match((await fetch(U + '/estilo.css')).headers.get('content-type'), /text.css/);
  // contas
  const tk = []; for (let i = 0; i < 4; i++) { const [c, r] = await post('/api/cadastro', { usuario: 'jog' + i, email: i ? '' : 'Chefe@teste.com', senha: '123456' }); assert.equal(c, 201); assert.equal(r.eu.admin, false); tk.push(r.token); }
  assert.equal((await post('/api/cadastro', { usuario: 'JOG1', senha: '123456' }))[0], 409); assert.equal((await post('/api/cadastro', { usuario: 'a b', senha: '123456' }))[0], 400); assert.equal((await post('/api/cadastro', []))[0], 400);
  assert.equal((await post('/api/entrar', { login: 'CHEFE@teste.com', senha: '123456' }))[0], 200); assert.equal((await post('/api/entrar', { login: 'jog1', senha: 'nao' }))[0], 401); assert.equal((await post('/api/entrar', { login: { a: 1 }, senha: 1 }))[0], 401);
  assert.equal((await post('/api/admin/senha', { login: 'jog1' }, tk[1]))[0], 403);
  // código por e-mail: resposta igual, cinco erros matam, acerto troca a senha, derruba sessão e confirma o admin
  assert.deepEqual(await post('/api/senha/pedir', { login: 'ninguem' }), await post('/api/senha/pedir', { login: 'jog0' }));
  const acha = async () => { const { rows: [k] } = await db.query('select usuario_id, codigo_hash from cajueiro_teste.codigos_senha order by id desc limit 1'); for (let i = 0; i < 1e6; i++) { const c = String(i).padStart(6, '0'); if (crypto.createHmac('sha256', chave).update(k.usuario_id + ':' + c).digest('base64url') === k.codigo_hash) return c; } };
  let cod = await acha(); for (let i = 0; i < 5; i++) assert.equal((await post('/api/senha/verificar', { login: 'jog0', codigo: 'x' }))[0], 400); assert.equal((await post('/api/senha/verificar', { login: 'jog0', codigo: cod }))[0], 400);
  await post('/api/senha/pedir', { login: 'jog0' }); cod = await acha(); const [, v] = await post('/api/senha/verificar', { login: 'jog0', codigo: cod }); assert.ok(v.trocar); assert.equal((await post('/api/senha/verificar', { login: 'jog0', codigo: cod }))[0], 400);
  const [c0, novo] = await post('/api/senha/trocar', { trocar: v.trocar, senha: 'nova123' }); assert.equal(c0, 200); assert.equal(novo.eu.admin, true); assert.equal((await post('/api/senha/trocar', { trocar: v.trocar, senha: 'outra123' }))[0], 400);
  assert.equal((await fetch(U + '/api/eu', { headers: { authorization: 'Bearer ' + tk[0] } })).status, 401); assert.equal((await fetch(U + '/api/eu', { headers: { authorization: 'Bearer ' + v.trocar } })).status, 401); tk[0] = novo.token;
  // provisória do Admin
  const [, pv] = await post('/api/admin/senha', { login: 'jog3' }, tk[0]); assert.match(pv.provisoria, /^\d{6}$/); const [, t3] = await post('/api/entrar', { login: 'jog3', senha: pv.provisoria }); assert.ok(t3.trocar && !t3.token); tk[3] = (await post('/api/senha/trocar', { trocar: t3.trocar, senha: '654321' }))[1].token;
  // Google
  const g = (sub, email, aud = 'cid') => JSON.stringify({ aud, iss: 'accounts.google.com', email_verified: 'true', sub, email }); assert.equal((await post('/api/google', { credential: g('a', 'chefe@teste.com') }))[1].eu.usuario, 'jog0'); assert.equal((await post('/api/google', { credential: g('b', 'b@g.com', 'outro') }))[0], 401); assert.equal((await post('/api/google', { credential: g('c', 'ab@g.com') }))[0], 200); tk[0] = (await post('/api/google', { credential: g('a', 'chefe@teste.com') }))[1].token;
  // perfil: apelido, retrato e foto enviada; nada torto passa
  const jpg = Buffer.concat([Buffer.from('ffd8ffe0', 'hex'), Buffer.alloc(500), Buffer.from('ffd9', 'hex')]).toString('base64'), perf = b => post('/api/perfil', b, tk[1]);
  assert.equal((await post('/api/perfil', { apelido: 'x' }))[0], 401); for (const a of ['x', 'a'.repeat(17), '<b>oi</b>']) assert.equal((await perf({ apelido: a }))[0], 400); assert.equal((await perf({ imagem: Buffer.from('<svg onload=1>'.repeat(20)).toString('base64') }))[0], 400); assert.equal((await perf({ imagem: 'A'.repeat(95000) }))[0], 413);
  const [, pf] = await perf({ apelido: ' Zé  da Orla ', imagem: jpg }); assert.equal(pf.apelido, 'Zé da Orla'); const ft = await fetch(U + '/foto/' + pf.foto); assert.equal(ft.headers.get('content-type'), 'image/jpeg'); assert.equal((await perf({ apelido: '', foto: 'ze' }))[1].foto, 'ze'); assert.equal((await fetch(U + '/foto/' + pf.foto)).status, 404); assert.equal((await perf({ foto: '../x' }))[1].foto, 'ze');
  await perf({ apelido: 'Ruim', imagem: jpg }); assert.equal((await post('/api/admin/foto', { login: 'jog1' }, tk[1]))[0], 403); assert.equal((await post('/api/admin/foto', { login: 'jog1' }, tk[0]))[0], 200); assert.equal((await db.query('select count(*)::int n from cajueiro_teste.fotos')).rows[0].n, 0);
  for (let i = 0; i < 9; i++) await post('/api/entrar', { login: 'jog2', senha: 'x' }); assert.equal((await post('/api/entrar', { login: 'jog2', senha: '123456' }))[0], 429);
  console.log('contas ok');

  // sala: 4 pessoas, boneco sem repetir, nível respeitado, partida inteira
  assert.equal((await liga('nada.x')).fim, 4001);
  const w = await Promise.all(tk.map(liga)); m(w[0], { t: 'criar' }); await ate(() => w[0].s, 'criar'); const codigo = w[0].s.codigo;
  for (const x of w.slice(1)) m(x, { t: 'entrar', codigo: codigo.toLowerCase() }); await ate(() => w[0].s.gente.length === 4, 'entrar'); m(w[1], { t: 'escolher' }); await ate(() => w[1].erros.length, 'só o dono');
  w[0].send('lixo'); w[0].send('null'); w[0].send('[]'); m(w[0], { t: 'config', dupla: true, modo: 'xis' }); await ate(() => w[0].s.dupla, 'dupla'); assert.equal(w[0].s.modo, 'rapido'); m(w[0], { t: 'sortear' }); await ate(() => w[0].s.gente.every(p => p.time !== null), 'sorteio'); m(w[0], { t: 'config', dupla: false }); m(w[0], { t: 'escolher' }); await ate(() => w[3].s.fase === 'escolha', 'escolha');
  const joga = x => { x.muda = () => { const s = x.s; if (s.fase !== 'jogo') return; const j = s.lug.findIndex(l => l.id === x.id); let a = robo({ ...s.jogo, baralho: [] }, j); if (a && x.ult !== s.jogo.n) { x.ult = s.jogo.n; m(x, { t: 'jogar', n: s.jogo.n, a }); if (Math.random() < .2) m(x, { t: 'jogar', n: s.jogo.n, a }); } }; x.muda(); };
  w.forEach((x, i) => x.id = w[0].s.gente.find(p => p.nome === 'jog' + i).id); w.forEach(joga);
  m(w[0], { t: 'boneco', k: 'ze' }); await ate(() => w[0].erros.some(e => /fechado/.test(e)), 'nível'); m(w[0], { t: 'boneco', k: 'caju' }); await ate(() => w[1].s.escolhas[w[0].id], 'escolheu'); m(w[1], { t: 'boneco', k: 'caju' }); await ate(() => w[1].erros.some(e => /Alguém/.test(e)), 'repetido');
  m(w[0], { t: 'frase', n: 3 }); await ate(() => w[2].frase === 3, 'frase');
  await ate(() => w[0].s.fase === 'jogo' || w[0].s.fase === 'fim', 'começar'); assert.equal(w[0].s.jogo.baralho, undefined);
  await ate(() => w[0].s.fase === 'fim' && w[0].s.premios, 'fim', 60000); const f = w[0].s; assert.equal(new Set(f.jogo.jog.map(p => p.boneco)).size, 4); assert.ok(f.premios.every(p => p.depois === p.antes + p.total)); assert.ok(f.premios[f.jogo.fim.venc[0]].total > 0);
  assert.equal((await db.query('select sum(xp)::int x from cajueiro_teste.usuarios')).rows[0].x, f.premios.reduce((a, p) => a + p.total, 0)); assert.equal((await db.query('select count(*)::int n from cajueiro_teste.salas')).rows[0].n, 0);
  console.log('partida ok: rodada', f.jogo.fim.rodada, 'XP', f.premios.map(p => p.total)); w.forEach(x => x.muda = null);

  const solto = await liga(tk[1]); /* reabre a conexão */ solto.s = 0; m(solto, { t: 'oi' }); await ate(() => solto.s, 'oi de novo'); assert.equal(solto.erros.length, 0); w[1] = Object.assign(solto, { id: w[1].id });
  // robôs, reinício no meio, ausência e abandono
  m(w[3], { t: 'sair' }); m(w[2], { t: 'sair' }); m(w[0], { t: 'denovo' }); await ate(() => w[0].s?.fase === 'espera' && w[0].s.gente.length === 2, 'denovo'); m(w[0], { t: 'config', robos: 2, modo: 'completo' }); w.slice(0, 2).forEach(joga); m(w[0], { t: 'escolher' });
  await ate(() => w[0].s.jogo?.rodada >= 4, 'rodada 4', 20000); const antes = w[0].s.jogo.rodada; srv.kill('SIGTERM'); await new Promise(r => srv.on('exit', r)); await sobe(.002);
  assert.equal((await db.query('select count(*)::int n from cajueiro_teste.salas')).rows[0].n, 1); await dorme(300);
  const a = await liga(tk[0]), b = await liga(tk[1]); assert.equal(a.s.fase, 'jogo'); assert.ok(a.s.jogo.rodada >= antes); a.id = w[0].id; joga(a); // b não joga: o relógio chama o robô para ele
  await ate(() => a.s.fase !== 'jogo' || a.s.lug.some(l => l.id === w[1].id && l.auto), 'ausente', 20000); if (a.s.fase === 'jogo') m(b, { t: 'sair' });
  await ate(() => a.s.fase === 'fim' && a.s.premios, 'fim 2', 60000); const jb = a.s.lug.findIndex(l => l.id === w[1].id); if (a.s.lug[jb].saiu) assert.equal(a.s.premios[jb].total, 0);
  assert.equal((await fetch(U + '/health')).status, 200); console.log('reinício e abandono ok'); console.log('ONLINE OK');
} finally { srv?.kill(); google.close(); await db.end(); }
process.exit(0);
