// Contas: cadastro, entrar, Google, código por e-mail e Admin Master. Base: servidor do Estica, com sessão que cai ao trocar a senha.
import crypto from 'node:crypto';
import { promisify } from 'node:util';
import nodemailer from 'nodemailer';
import { q, tx, migrar } from './db.mjs';
import { BONECOS } from '../public/dados.js';

const { ADMIN_EMAIL = '', GOOGLE_CLIENT_ID = '', SMTP_HOST, SMTP_PORT = 587, SMTP_USUARIO, SMTP_SENHA, EMAIL_REMETENTE } = process.env;
await migrar();
const SEGREDO = process.env.SESSION_SECRET || (await q("insert into segredos values ('sessao', $1) on conflict (nome) do update set valor = segredos.valor returning valor", [crypto.randomBytes(32).toString('hex')])).rows[0].valor;
const TOKENINFO = process.env.GOOGLE_TOKENINFO_URL || 'https://oauth2.googleapis.com/tokeninfo'; // trocado só no teste
const scrypt = promisify(crypto.scrypt), hmac = s => crypto.createHmac('sha256', SEGREDO).update(s).digest('base64url');
const igual = (a, b) => { a = Buffer.from(a); b = Buffer.from(b); return a.length === b.length && crypto.timingSafeEqual(a, b); };
const hashSenha = async s => { const sal = crypto.randomBytes(16); return sal.toString('hex') + ':' + (await scrypt(s, sal, 64)).toString('hex'); };
const SENHA_FALSA = await hashSenha(crypto.randomUUID()); // conta inexistente gasta o mesmo tempo
const confere = async (s, h) => { const [sal, hex] = (h || SENHA_FALSA).split(':'); return igual(await scrypt(s, Buffer.from(sal, 'hex'), 64), Buffer.from(hex, 'hex')) && !!h; };

const assina = (o, ms) => { const p = Buffer.from(JSON.stringify({ ...o, exp: Date.now() + ms })).toString('base64url'); return p + '.' + hmac(p); };
const abre = t => { try { const [p, s] = String(t || '').split('.'); if (!p || !s || !igual(s, hmac(p))) return null; const o = JSON.parse(Buffer.from(p, 'base64url')); return o.exp > Date.now() ? o : null; } catch { return null; } };
const CAMPOS = 'id::int, usuario, email, admin, xp, versao, apelido, foto', eAdmin = e => !!ADMIN_EMAIL && e === ADMIN_EMAIL.toLowerCase();
export const publico = u => ({ id: u.id, usuario: u.usuario, admin: u.admin, xp: u.xp, apelido: u.apelido, foto: u.foto });
const sessao = u => ({ token: assina({ id: u.id, v: u.versao }, 30 * 864e5), eu: publico(u) });
export async function quem(token) { const o = abre(token); if (!o || o.k) return null; const { rows: [u] } = await q(`select ${CAMPOS} from usuarios where id = $1 and versao = $2`, [o.id, o.v]); return u || null; }

// limites na memória: chave -> horários
const usos = new Map();
const passou = (chave, max, min) => { const agora = Date.now(), l = (usos.get(chave) || []).filter(x => agora - x < min * 6e4); l.push(agora); usos.set(chave, l); return l.length > max; };
setInterval(() => { for (const [k, l] of usos) if (Date.now() - l.at(-1) > 36e5) usos.delete(k); }, 6e5).unref();

const correio = SMTP_HOST ? nodemailer.createTransport({ host: SMTP_HOST, port: +SMTP_PORT, secure: +SMTP_PORT === 465, auth: SMTP_USUARIO ? { user: SMTP_USUARIO, pass: SMTP_SENHA } : undefined, connectionTimeout: 1e4, socketTimeout: 1e4 }) : null;
async function mandaCodigo(u, codigo) {
  if (!correio) return console.warn('Código não enviado: e-mail não configurado (SMTP_HOST).');
  await correio.sendMail({ from: EMAIL_REMETENTE, to: u.email, subject: `Seu código do Cajueiro Imobiliário: ${codigo}`,
    text: `Oi, ${u.usuario}! Seu código é ${codigo}.\nEle vale 10 minutos. Não passe para ninguém.\nSe não foi você que pediu, ignore esta mensagem.`,
    html: `<div style="background:#1F8A8C;padding:28px 16px;font-family:Arial,sans-serif"><div style="max-width:420px;margin:auto;background:#F8E6BF;border-radius:18px;padding:24px;color:#33200F;text-align:center"><h1 style="margin:0 0 8px;font-size:24px">Cajueiro Imobiliário</h1><p>Oi, ${u.usuario}! Use este código para criar a sua senha nova:</p><p style="font-size:36px;letter-spacing:8px;font-weight:bold;color:#C7391B;margin:16px 0">${codigo}</p><p style="font-size:14px">Vale 10 minutos. Não passe para ninguém. Se não foi você que pediu, ignore esta mensagem.</p></div></div>` });
}

const RX_USUARIO = /^[a-zA-Z0-9_.]{3,20}$/, RX_EMAIL = /^[^\s@]{1,64}@[^\s@]+\.[^\s@]+$/, texto = v => typeof v === 'string' ? v.slice(0, 200) : '';
const ACHA = 'lower(usuario) = lower($1) or lower(email) = lower($1)', LENTO = [429, { erro: 'Muitas tentativas. Espere alguns minutos.' }];
const trocaSenha = async (c, id, senha, email) => (await c.query(`update usuarios set senha = $2, provisoria_ate = null, versao = versao + 1, admin = admin or $3 where id = $1 returning ${CAMPOS}`, [id, await hashSenha(senha), email])).rows[0];

// Cada rota devolve [status, corpo]
export const rotas = {
  'GET /api/config': async () => [200, { googleClientId: GOOGLE_CLIENT_ID }],
  'POST /api/cadastro': async (b, ip) => {
    if (passou('cad' + ip, 10, 10)) return LENTO;
    const usuario = texto(b.usuario).trim(), email = texto(b.email).trim().toLowerCase(), senha = texto(b.senha);
    if (!RX_USUARIO.test(usuario)) return [400, { erro: 'O usuário precisa ter de 3 a 20 letras, números, ponto ou _' }];
    if (email && !RX_EMAIL.test(email)) return [400, { erro: 'Confira o e-mail' }];
    if (senha.length < 6) return [400, { erro: 'A senha precisa ter pelo menos 6 caracteres' }];
    try { const { rows: [u] } = await q(`insert into usuarios (usuario, email, senha) values ($1, nullif($2, ''), $3) returning ${CAMPOS}`, [usuario, email, await hashSenha(senha)]); return [201, sessao(u)]; } // nunca nasce admin: e-mail digitado não prova nada
    catch (e) { if (e.code === '23505') return [409, { erro: 'Esse usuário ou e-mail já tem cadastro' }]; throw e; }
  },
  'POST /api/entrar': async (b, ip) => {
    const login = texto(b.login).trim(), chave = 'log' + login.toLowerCase();
    if (passou('ip' + ip, 30, 10) || passou(chave, 8, 15)) return LENTO;
    const { rows: [u] } = await q(`select ${CAMPOS}, senha, provisoria_ate from usuarios where ${ACHA}`, [login]), certa = await confere(texto(b.senha), u?.senha);
    if (!certa || (u.provisoria_ate && u.provisoria_ate < new Date())) {
      if (u?.provisoria_ate && usos.get(chave)?.length >= 5) await q('update usuarios set senha = null, provisoria_ate = null where id = $1', [u.id]); // 6 números não aguentam chute
      return [401, { erro: 'Usuário, e-mail ou senha não conferem' }];
    }
    usos.delete(chave);
    if (u.provisoria_ate) return [200, { trocar: assina({ id: u.id, v: u.versao, k: 'troca' }, 6e5) }];
    return [200, sessao(u)];
  },
  'POST /api/google': async (b, ip) => {
    if (!GOOGLE_CLIENT_ID) return [400, { erro: 'Entrar com Google não está ativado' }];
    if (passou('goo' + ip, 20, 10)) return LENTO;
    const r = await fetch(TOKENINFO + '?id_token=' + encodeURIComponent(typeof b.credential === 'string' ? b.credential : ''), { signal: AbortSignal.timeout(1e4) }), g = r.ok ? await r.json() : {}; // o Google confere a assinatura
    if (g.aud !== GOOGLE_CLIENT_ID || !['accounts.google.com', 'https://accounts.google.com'].includes(g.iss) || g.email_verified !== 'true' || !g.sub) return [401, { erro: 'Não deu para confirmar sua conta Google' }];
    const email = g.email.toLowerCase(), adm = eAdmin(email);
    // ligar pelo e-mail derruba a senha antiga: quem a criou pode não ser o dono do Gmail
    let { rows: [u] } = await q(`update usuarios set senha = case when google_sub is null then null else senha end, versao = versao + (google_sub is null)::int, google_sub = $1, admin = admin or $3
      where id = (select id from usuarios where google_sub = $1 or email = $2 order by google_sub = $1 desc nulls last limit 1) returning ${CAMPOS}`, [g.sub, email, adm]);
    const base = (email.split('@')[0].replace(/[^a-z0-9_.]/g, '').slice(0, 14) + 'xx').slice(0, 14).padEnd(3, 'x').replace(/xx$/, '') || 'jogador';
    for (let i = 0; !u && i < 20; i++) ({ rows: [u] } = await q(`insert into usuarios (usuario, email, google_sub, admin) values ($1, $2, $3, $4) on conflict do nothing returning ${CAMPOS}`, [i || base.length < 3 ? base + crypto.randomInt(1000, 9999) : base, email, g.sub, adm]));
    return u ? [200, sessao(u)] : [409, { erro: 'Não deu para criar a conta. Tente de novo.' }];
  },
  'POST /api/senha/pedir': async (b, ip) => {
    const login = texto(b.login).trim(), resposta = [200, { ok: true }];
    if (passou('cod' + ip, 10, 60)) return LENTO;
    if (!login || passou('ped' + login.toLowerCase(), 3, 60)) return resposta;
    const { rows: [u] } = await q(`select ${CAMPOS} from usuarios where ${ACHA}`, [login]);
    if (!u?.email) return resposta;
    const codigo = String(crypto.randomInt(0, 1e6)).padStart(6, '0');
    await tx(async c => { await c.query('update codigos_senha set usado = true where usuario_id = $1 and not usado', [u.id]); await c.query('insert into codigos_senha (usuario_id, codigo_hash) values ($1, $2)', [u.id, hmac(u.id + ':' + codigo)]); });
    mandaCodigo(u, codigo).catch(e => console.error('E-mail do código falhou:', e.message)); // sem esperar: o tempo da resposta não revela se a conta existe
    return resposta;
  },
  // confere e gasta o código; devolve um bilhete de 10 min que só serve para trocar a senha uma vez
  'POST /api/senha/verificar': async (b, ip) => {
    if (passou('ver' + ip, 30, 60)) return LENTO;
    const { rows: [k] } = await q(`update codigos_senha set tentativas = tentativas + 1 where id = (select c.id from codigos_senha c join usuarios on usuarios.id = usuario_id where (${ACHA}) order by c.criado_em desc limit 1)
      and not usado and tentativas < 5 and expira_em > now() returning id, usuario_id::int, codigo_hash`, [texto(b.login).trim()]);
    if (!k || !igual(k.codigo_hash, hmac(k.usuario_id + ':' + texto(b.codigo)))) return [400, { erro: 'Código errado ou vencido. Confira ou peça outro.' }];
    if (!(await q('update codigos_senha set usado = true where id = $1 and not usado returning id', [k.id])).rowCount) return [400, { erro: 'Esse código já foi usado' }];
    const { rows: [u] } = await q('select versao, email from usuarios where id = $1', [k.usuario_id]);
    return [200, { trocar: assina({ id: k.usuario_id, v: u.versao, e: u.email, k: 'troca' }, 6e5) }];
  },
  'POST /api/senha/trocar': async b => {
    const o = abre(b.trocar), senha = texto(b.senha);
    if (o?.k !== 'troca') return [400, { erro: 'O tempo acabou. Peça outro código.' }];
    if (senha.length < 6) return [400, { erro: 'A senha precisa ter pelo menos 6 caracteres' }];
    const { rows: [a] } = await q('select 1 from usuarios where id = $1 and versao = $2', [o.id, o.v]); if (!a) return [400, { erro: 'Essa troca já foi feita. Peça outro código.' }];
    return [200, sessao(await trocaSenha({ query: q }, o.id, senha, eAdmin(o.e)))]; // código recebido no e-mail prova que ele é da pessoa
  },
};
// rotas com sessão: (corpo, eu)
export const rotasEu = {
  'GET /api/eu': async (_, eu) => [200, publico(eu)],
  'POST /api/perfil': async (b, eu) => {
    if (passou('perf' + eu.id, 20, 10)) return LENTO;
    const apelido = texto(b.apelido).normalize('NFC').replace(/\s+/g, ' ').trim(), n = [...apelido].length;
    if (apelido && (n < 2 || n > 16 || !/^[\p{L}\p{M}\p{N} ._-]+$/u.test(apelido))) return [400, { erro: 'O apelido precisa ter de 2 a 16 letras ou números' }];
    const u = await tx(async c => {
      let foto = BONECOS.some(x => x.k === b.foto) ? b.foto : eu.foto;
      if (typeof b.imagem === 'string') {
        const img = Buffer.from(b.imagem, 'base64'); if (img.length > 6e4 || img.length < 100 || img.readUIntBE(0, 3) !== 0xffd8ff) return null; // só JPEG, já reduzido no aparelho
        foto = crypto.randomUUID(); await c.query('insert into fotos (usuario_id, id, imagem) values ($1, $2, $3) on conflict (usuario_id) do update set id = excluded.id, imagem = excluded.imagem, criado_em = now()', [eu.id, foto, img]);
      } else if (foto !== eu.foto) await c.query('delete from fotos where usuario_id = $1', [eu.id]);
      return (await c.query(`update usuarios set apelido = nullif($2, ''), foto = $3 where id = $1 returning ${CAMPOS}`, [eu.id, apelido, foto])).rows[0];
    });
    return u ? [200, publico(u)] : [400, { erro: 'Não consegui usar essa foto. Tente outra.' }];
  },
  'POST /api/admin/foto': async (b, eu) => {
    if (!eu.admin) return [403, { erro: 'Só o Administrador Master' }];
    const { rows: [u] } = await q(`with u as (update usuarios set foto = 'caju', apelido = null where ${ACHA} returning id, usuario), f as (delete from fotos where usuario_id in (select id from u)) select usuario from u`, [texto(b.login).trim()]);
    return u ? [200, { usuario: u.usuario }] : [404, { erro: 'Não achei esse jogador' }];
  },
  'POST /api/admin/senha': async (b, eu) => {
    if (!eu.admin) return [403, { erro: 'Só o Administrador Master' }];
    const prov = String(crypto.randomInt(0, 1e6)).padStart(6, '0');
    const { rows: [u] } = await q(`update usuarios set senha = $2, versao = versao + 1, provisoria_ate = now() + interval '48 hours' where (${ACHA}) and id <> $3 returning usuario`, [texto(b.login).trim(), await hashSenha(prov), eu.id]);
    return u ? [200, { usuario: u.usuario, provisoria: prov }] : [404, { erro: 'Não achei esse jogador' }];
  },
};
