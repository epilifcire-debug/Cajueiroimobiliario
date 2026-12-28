// Telas do Cajueiro. Recebe a mesa (do servidor ou do treino), anima os acontecimentos em ordem e só então mostra os botões.
import * as C from './cena.js';
import { COR, GRUPO, CASA, CASAS, FOTOS, CARTAS, BONECOS } from './dados.js';
import { pintaCarta, revela } from './cartas.js';
import { temArte, alturaArte, desenha } from './desenhos.js';
import { novoJogo, age, robo, daVez, duracao, noLugarDeGente, mesmoTime, grupoCheio, aluguel, tabela, patrimonio, podeConstruir, maxObra, podeVenderCasa, podeHipotecar, resgate, temCasa, xpDoNivel, nivel, RODADAS, FIANCA } from './regras.js';
const VERSAO = 'v1.11.0', $ = i => document.getElementById(i), dorme = ms => new Promise(r => setTimeout(r, ms));
let calmo = document.documentElement.classList.contains('calmo');
document.querySelectorAll('.versao').forEach(e => e.textContent = VERSAO);
const mil = v => v.toLocaleString('pt-BR') + ' mil', din = v => '$\u00a0' + Math.round(v * 1000).toLocaleString('pt-BR');
const el = (t, x, c) => { const e = document.createElement(t); if (x != null) e.textContent = x; if (c) e.className = c; return e; }, bt = (x, f, c) => { const b = el('button', x, c); b.type = 'button'; b.onclick = f; return b; };
const memo = { le: (k, p) => { try { return JSON.parse(localStorage.getItem('cajueiro-' + k)) ?? p; } catch { return p; } }, poe: (k, v) => { try { v == null ? localStorage.removeItem('cajueiro-' + k) : localStorage.setItem('cajueiro-' + k, JSON.stringify(v)); } catch {} } };
const SOLO = ['#C7391B', '#1D5FA8', '#2C8F4A', '#8A3FA0'], DUPLA = [['#C7391B', '#E0812F'], ['#1D5FA8', '#2AA0B8']], MARCA = ['●', '▲', '■', '◆'];
const FRASES = ['Boa jogada!', 'Tô de olho nesse lugar', 'Bora negociar?', 'Me ajuda aí, dupla!', 'Segura que vem hotel!', 'Eita, doeu no bolso!', 'Arretado!', 'Sorte demais!', 'Calma, minha vez vai chegar', 'Valeu!', 'Vamos juntos!', 'Bom jogo!'];
const ENF = { madeira: [30, 'Dados de madeira'], dourado: [33, 'Caju Dourado'], renda: [35, 'Base de renda'], noite: [40, 'Orla à noite'], hotel: [45, 'Hotel dourado'] };
const HISTORIA = { ze: 'Homenagem a José Martins Ribeiro Nunes, o Zé Peixe (1927–2012), prático que guiava os navios na barra do Rio Sergipe e voltava para casa a nado.', inacio: 'Inácio Joaquim Barbosa presidia a província quando a capital de Sergipe mudou de São Cristóvão para Aracaju, em 17 de março de 1855.', rendeira: 'A renda irlandesa de Divina Pastora, em Sergipe, é patrimônio cultural do Brasil.', cangaceiro: 'A Grota do Angico, em Poço Redondo, no sertão sergipano, guarda a memória do cangaço.' };
const fotoUrl = f => /^[0-9a-f-]{36}$/.test(f) ? '/foto/' + f : `/m/r_${f || 'caju'}.webp`, imagem = (src, c) => { const m = new Image(); m.src = src; m.alt = ''; m.className = c; return m; }, meuNome = () => eu.apelido || eu.usuario;
let eu = null, token = memo.le('sessao'), S = null, tela = '', treino = null;
C.setSom(memo.le('som', true)); { const q = memo.le('qualidade', null); if ([0, 1, 2].includes(q)) C.setQualidade(q, true); } C.noite(false);

/* ---------- telas ---------- */
function mostra(t) { if (tela === t) return; tela = t; for (const i of ['entrada', 'inicio', 'sala', 'escolha', 'jogo']) $(i).hidden = i !== t; if (t === 'jogo') C.setTela('mesa'); else { $('carta').hidden = true; if (t === 'escolha') C.setTela('vitrine'); else C.mapa(); } versaoNova(); }
let avisoT; const avisa = (x, ms = 2200) => { $('aviso').textContent = x; $('aviso').classList.add('on'); clearTimeout(avisoT); avisoT = setTimeout(() => $('aviso').classList.remove('on'), ms); };
const erro = x => tela === 'jogo' ? avisa(x) : $({ entrada: 'msgLogin', inicio: 'msgInicio', sala: 'msgSala', escolha: 'msgEsc' }[tela]).textContent = x;
const F = $('folha'); let folhaNome = ''; const folha = (nome, tit, ...f) => { folhaNome = nome; F.replaceChildren(el('h2', tit), ...f); if (!F.open) F.showModal(); F.scrollTop = 0; }, fecha = () => { folhaNome = ''; F.close(); }; F.onclose = () => folhaNome = ''; F.onclick = e => { if (e.target === F && !['fim', 'proposta'].includes(folhaNome)) fecha(); }; F.oncancel = e => { if (folhaNome === 'fim') e.preventDefault(); };
// transição do app: a face do dado gira, cobre e recua (no card e em tela cheia)
async function dado(e, meio) { if (calmo) return meio(); e.classList.add('on'); const v = (a, b, g1, g2) => e.animate([{ transform: `scale(${a}) rotate(${g1}deg)` }, { transform: `scale(${b}) rotate(${g2}deg)` }], { duration: 380, easing: 'cubic-bezier(.5,0,.3,1)', fill: 'forwards' }).finished; await v(0, 1, -90, 0); try { await meio(); } finally { await v(1, 0, 0, 90); e.classList.remove('on'); } }

/* ---------- conta ---------- */
async function chama(rota, corpo) { let r; try { r = await fetch(rota, { method: corpo ? 'POST' : 'GET', headers: token ? { authorization: 'Bearer ' + token } : {}, body: corpo && JSON.stringify(corpo) }); } catch { throw new Error('Sem internet. Confira a conexão e tente de novo.'); } const d = await r.json().catch(() => ({})); if (!r.ok) throw new Error(d.erro || 'O servidor não respondeu. Tente de novo.'); return d; }
const VISTAS = ['vEscolhe', 'vEntrar', 'vCriar', 'vPedir', 'vCodigo', 'vNova'];
const card = el('div'); card.id = 'dadinho'; card.append(el('i'), el('i'), el('i'), el('i')); $('cardLogin').append(card);
const vista = v => dado(card, () => { $('msgLogin').textContent = ''; for (const x of VISTAS) $(x).hidden = x !== v; $('cardLogin').scrollTop = 0; if (v === 'vCodigo') otp(); }).then(() => $(v).querySelector('input')?.focus());
document.querySelectorAll('[data-v]').forEach(b => b.onclick = () => vista(b.dataset.v)); $('bEntrar').onclick = () => vista('vEntrar'); $('bCriarConta').onclick = () => vista('vCriar');
let bilhete = null;
async function recebeSessao(d) { if (d.trocar) { bilhete = d.trocar; return vista('vNova'); } token = d.token; memo.poe('sessao', token); eu = d.eu; await dado($('dado'), async () => { conecta(); await Promise.race([new Promise(r => chegou = r), dorme(4000)]); if (tela === 'entrada') inicio(); }); }
const form = (id, f) => $(id).onsubmit = async e => { e.preventDefault(); const b = $(id).querySelector('.ir'); b.disabled = true; $('msgLogin').textContent = ''; try { await f(); } catch (x) { $('msgLogin').textContent = x.message; } finally { b.disabled = false; } };
form('vEntrar', async () => recebeSessao(await chama('/api/entrar', { login: $('eLogin').value, senha: $('eSenha').value })));
form('vCriar', async () => recebeSessao(await chama('/api/cadastro', { usuario: $('cUsuario').value.trim(), email: $('cEmail').value.trim(), senha: $('cSenha').value })));
form('vPedir', async () => { await chama('/api/senha/pedir', { login: $('pLogin').value }); await vista('vCodigo'); });
form('vNova', async () => { if ($('nSenha').value !== $('nConf').value) throw new Error('As duas senhas precisam ser iguais'); recebeSessao(await chama('/api/senha/trocar', { trocar: bilhete, senha: $('nSenha').value })); });
$('bReenviar').onclick = async () => { try { await chama('/api/senha/pedir', { login: $('pLogin').value }); $('msgLogin').textContent = 'Pedido feito. Se a conta tiver e-mail, um código novo está a caminho.'; } catch (x) { $('msgLogin').textContent = x.message; } };
function otp() { // seis caixas com um campo de verdade por cima: colar e preenchimento automático funcionam
  const o = $('otp'), i = el('input', null, 'otp-input'), VISTO = [[-34, 2], [-22, 13], [-10, 24], [6, 9], [22, -6], [38, -22]], L = innerWidth <= 360 ? 46 : 52; Object.assign(i, { inputMode: 'numeric', autocomplete: 'one-time-code', maxLength: 6, ariaLabel: 'Código de 6 números' });
  const cx = VISTO.map(([x, y], k) => { const c = el('div', null, 'otp-caixa'); c.ariaHidden = 'true'; c.style.cssText = `--i:${k};--dx:${x - (k - 2.5) * L}px;--dy:${y}px`; return c; }), est = e => o.className = 'otp otp--' + e;
  o.replaceChildren(i, ...cx); o.insertAdjacentHTML('beforeend', '<svg class="otp-visto" viewBox="0 0 92 64" aria-hidden="true"><path d="M12 34 L36 56 L84 10"/></svg>'); o.className = 'otp otp--entrada otp--digitando'; setTimeout(() => o.classList.remove('otp--entrada'), 800);
  const pinta = () => cx.forEach((c, k) => { c.classList.toggle('ativa', k === Math.min(i.value.length, 5)); if (c.textContent !== (i.value[k] || '')) c.replaceChildren(...(i.value[k] ? [el('span', i.value[k], 'otp-digito')] : [])); }); pinta();
  i.oninput = async () => { i.value = i.value.replace(/\D/g, '').slice(0, 6); est('digitando'); pinta(); if (i.value.length < 6) return; i.disabled = true; est('conferindo'); $('msgLogin').textContent = '';
    try { bilhete = (await chama('/api/senha/verificar', { login: $('pLogin').value, codigo: i.value })).trocar; est('ok'); await dorme(calmo ? 0 : 1650); vista('vNova'); } catch (x) { est('erro'); $('msgLogin').textContent = x.message; await dorme(500); i.disabled = false; i.value = ''; pinta(); i.focus(); } };
}
chama('/api/config').then(({ googleClientId: id }) => { if (!id) return; const s = el('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true; s.onload = () => { google.accounts.id.initialize({ client_id: id, callback: async ({ credential }) => { try { await recebeSessao(await chama('/api/google', { credential })); } catch (x) { $('msgLogin').textContent = x.message; } } }); google.accounts.id.renderButton($('gBtn'), { theme: 'filled_black', size: 'large', shape: 'pill', text: 'continue_with', locale: 'pt-BR', width: 280 }); $('gBtn').hidden = false; }; document.head.append(s); }).catch(() => {});
function sairConta() { memo.poe('sessao', null); token = eu = null; const w = ws; ws = null; w?.close(4000); for (const x of VISTAS) $(x).hidden = x !== 'vEscolhe'; mostra('entrada'); }
$('bSairConta').onclick = sairConta;

/* ---------- servidor ---------- */
let ws = null, espera = 1000, chegou = () => {}; const manda = o => treino ? treino.manda(o) : ws?.readyState === 1 ? ws.send(JSON.stringify(o)) : erro('Sem conexão agora. Já estou tentando de novo.');
function conecta() {
  if (!token) return; const w = ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws');
  w.onopen = () => w.send(JSON.stringify({ t: 'oi', token }));
  w.onmessage = e => { const m = JSON.parse(e.data); if (m.t === 'eu') { eu = m.eu; espera = 1000; $('fxCon').hidden = true; const c = new URLSearchParams(location.search).get('sala'); if (c) { history.replaceState(null, '', '/'); w.send(JSON.stringify({ t: 'entrar', codigo: c })); } } if (treino) return; if (m.t === 'erro') erro(m.erro); if (m.t === 'frase') frase(m); if (m.t === 'sala') { recebe(m.sala, m.ev); chegou(); } };
  w.onclose = e => { if (w !== ws) return; if (e.code === 4001) return sairConta(); if (e.code === 4002) { $('fxCon').textContent = 'O jogo foi aberto em outro lugar com a sua conta.'; $('fxCon').hidden = false; return; } if (!treino) { $('fxCon').textContent = 'Sem conexão. Tentando de novo…'; $('fxCon').hidden = false; } chegou(); setTimeout(() => w === ws && conecta(), espera); espera = Math.min(espera * 2, 15000); };
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && token && ws?.readyState === 3) { espera = 1000; conecta(); } });

/* ---------- treino: a mesma mesa, no aparelho ---------- */
function novoTreino() {
  const sala = { fase: 'escolha', modo: 'rapido', dupla: false, robos: 3, gente: [{ id: 0, nome: eu ? meuNome() : 'Você', nivel: eu ? nivel(eu.xp) : 1, online: true }], escolhas: {}, dono: 0, lug: null, jogo: null, premios: null, resta: null }; let livre = 0, t;
  const conta = () => { clearTimeout(t); const j = sala.jogo; if (!treino || !j || j.fim) return; for (let k = 1; k < 4; k++) { const a = robo(j, k); if (a) return t = setTimeout(() => joga(k, a), Math.max(0, livre - Date.now()) + 800); } };
  const joga = (k, a) => { const { erro: e, ev } = age(sala.jogo, k, a, Math.random); if (e) return avisa(e); livre = Math.max(Date.now(), livre) + duracao(sala.jogo, ev); if (sala.jogo.fim) sala.fase = 'fim'; recebe(structuredClone(sala), ev); conta(); };
  treino = { fim: () => clearTimeout(t), manda(m) {
    if (m.t === 'boneco') { const l = BONECOS.filter(b => b.k !== m.k && b.nv < 50).sort(() => Math.random() - .5), nomes = ['Você', 'Seu Zeca', 'Dona Zefa', 'Bastião']; sala.lug = nomes.map((nome, i) => ({ id: i ? null : 0, nome, online: true, enf: i ? [] : m.enf })); sala.jogo = novoJogo({ modo: 'rapido', jogs: nomes.map((nome, i) => ({ nome, boneco: i ? l[i].k : m.k, robo: !!i })) }, Math.random); sala.fase = 'jogo'; livre = Date.now() + 5000; recebe(structuredClone(sala), [{ t: 'comeca' }]); conta(); }
    if (m.t === 'jogar') joga(0, m.a); if (m.t === 'sair') { clearTimeout(t); treino = null; S = montada = null; fila.length = 0; if (token && ws?.readyState === 1) ws.send(JSON.stringify({ t: 'oi' })); token ? inicio() : mostra('entrada'); } if (m.t === 'denovo') { sala.jogo = sala.lug = null; sala.fase = 'escolha'; sala.escolhas = {}; recebe(structuredClone(sala)); }
  } }; recebe(structuredClone(sala));
}
$('bTreino').onclick = $('bTreino2').onclick = novoTreino;

/* ---------- início, sala e escolha ---------- */
const euId = () => treino ? 0 : eu?.id, meu = () => S?.lug?.findIndex(l => l.id === euId() && !l.saiu) ?? -1;
function inicio() { mostra('inicio'); if (!eu) return; const n = nivel(eu.xp), a = xpDoNivel(n), b = xpDoNivel(n + 1), prox = BONECOS.find(x => x.nv > n); $('oi').textContent = 'Oi, ' + meuNome() + '!'; $('fotoEu').src = fotoUrl(eu.foto); $('nv').textContent = 'Nível ' + n; $('xpBarra').style.transform = `scaleX(${n >= 50 ? 1 : (eu.xp - a) / (b - a)})`; $('xpTxt').textContent = n >= 50 ? 'Nível máximo. Você é lenda na orla!' : `Faltam ${b - eu.xp} XP para o nível ${n + 1}` + (prox ? `. ${prox.n} chega no nível ${prox.nv}.` : '.'); $('msgInicio').textContent = ''; $('bAdmin').hidden = !eu.admin; }
$('bCriar').onclick = () => manda({ t: 'criar' }); $('fSala').onsubmit = e => { e.preventDefault(); $('msgInicio').textContent = ''; manda({ t: 'entrar', codigo: $('cod').value.trim() }); };
$('bSairSala').onclick = () => manda({ t: 'sair' }); $('bEscolher').onclick = () => manda({ t: 'escolher' }); $('bSortear').onclick = () => manda({ t: 'sortear' }); $('bRobo').onclick = () => manda({ t: 'config', robos: S.robos + 1 }); $('bTiraRobo').onclick = () => manda({ t: 'config', robos: S.robos - 1 });
$('abaModo').onclick = e => e.target.dataset.m && manda({ t: 'config', modo: e.target.dataset.m }); $('abaDupla').onclick = e => e.target.dataset.d && manda({ t: 'config', dupla: e.target.dataset.d === '1' });
$('bConvidar').onclick = async () => { const url = location.origin + '/?sala=' + S.codigo, b = $('bConvidar'); try { if (navigator.share) await navigator.share({ title: 'Cajueiro Imobiliário', text: `Vem jogar comigo! O código da sala é ${S.codigo}.`, url }); else { await navigator.clipboard.writeText(url); b.textContent = 'Link copiado'; setTimeout(() => b.textContent = 'Convidar amigos', 2000); } } catch (x) { if (x.name !== 'AbortError') b.textContent = url; } };
function pintaSala() {
  mostra('sala'); const dono = S.dono === euId(); $('codigo').textContent = S.codigo; $('msgSala').textContent = '';
  for (const b of $('abaModo').children) { b.setAttribute('aria-pressed', b.dataset.m === S.modo); b.disabled = !dono; } for (const b of $('abaDupla').children) { b.setAttribute('aria-pressed', (b.dataset.d === '1') === S.dupla); b.disabled = !dono; }
  const nomeT = t => t === 0 ? 'Dupla vermelha' : t === 1 ? 'Dupla azul' : 'Sem dupla ainda';
  $('gente').replaceChildren(...S.gente.map(g => { const l = el('li'); l.append(imagem(fotoUrl(g.foto), 'foto'), el('span', g.nome + (g.id === S.dono ? ' (anfitrião)' : ''))); if (S.dupla) { l.style.borderLeft = `8px solid ${g.time === null ? '#B99A62' : DUPLA[g.time][0]}`; if (g.id === euId()) { const b = bt(g.time === null ? 'Entrar numa dupla' : 'Trocar', () => manda({ t: 'time', time: g.time === 0 ? 1 : 0 })); b.style.marginLeft = 'auto'; l.append(b); } else l.append(el('small', nomeT(g.time))); } else l.append(el('small', g.online ? 'Nível ' + g.nivel : 'Sem conexão')); return l; }), ...(S.robos ? [el('li', S.robos > 1 ? S.robos + ' robôs' : '1 robô')] : []), ...(S.gente.length + S.robos < 4 ? [el('li', `Cabem mais ${4 - S.gente.length - S.robos}`)] : []));
  $('mexe').hidden = !dono; $('bRobo').hidden = $('bTiraRobo').hidden = S.dupla; $('bRobo').disabled = S.gente.length + S.robos >= 4; $('bTiraRobo').disabled = !S.robos; $('bSortear').hidden = !S.dupla;
  $('bEscolher').disabled = !dono || S.gente.length + S.robos < 2; $('bEscolher').textContent = dono ? (S.gente.length + S.robos < 2 ? 'Chame alguém ou ponha um robô' : 'Escolher bonecos') : 'Esperando quem criou a sala';
}
let sel = null, fimEsc = 0; const enfs = () => memo.le('enf', Object.keys(ENF)).filter(e => ENF[e] && nivel(eu?.xp || 0) >= ENF[e][0]);
BONECOS.forEach(b => { const x = bt('', () => olha(b.k)), m = new Image(); m.src = `/m/t_${b.k}.webp`; m.alt = b.n; x.dataset.k = b.k; x.append(m); $('lista').append(x); });
function olha(k) { sel = k; pintaEscolha(); $('msgEsc').textContent = ''; C.vitrineMostra(k, enfs()).catch(() => $('msgEsc').textContent = 'Não consegui carregar este boneco. Toque nele de novo.'); $('lista').querySelector(`[data-k=${k}]`).scrollIntoView({ block: 'nearest', inline: 'center', behavior: calmo ? 'auto' : 'smooth' }); }
function pintaEscolha() {
  const n = S.gente.find(g => g.id === euId())?.nivel || 1, b = BONECOS.find(x => x.k === sel), dono = Object.entries(S.escolhas).find(([, k]) => k === sel), meuK = S.escolhas[euId()], quem = dono && S.gente.find(g => g.id === +dono[0]);
  for (const x of $('lista').children) { const c = BONECOS.find(y => y.k === x.dataset.k), de = Object.entries(S.escolhas).find(([, k]) => k === c.k); x.setAttribute('aria-pressed', c.k === sel); x.classList.toggle('preso', c.nv > n || !!de && +de[0] !== euId()); x.querySelector('b')?.remove(); if (c.nv > n) x.append(el('b', 'Nível ' + c.nv)); }
  $('bNome').textContent = b.n; $('bNivel').textContent = b.nv > n ? 'Nível ' + b.nv : ''; $('bJeito').textContent = b.d; $('bVou').disabled = b.nv > n || !!quem && quem.id !== euId() || meuK === sel;
  $('bVou').textContent = meuK === sel ? 'Escolhido! Esperando os outros…' : quem ? quem.nome + ' já ficou com esse' : b.nv > n ? `Libera no nível ${b.nv}` : 'Vou com esse!';
}
$('bVou').onclick = () => { memo.poe('boneco', sel); $('bVou').disabled = true; $('bVou').textContent = 'Montando…'; manda({ t: 'boneco', k: sel, enf: enfs() }); };
setInterval(() => { if (tela === 'escolha') $('tempoEsc').textContent = fimEsc ? `${Math.max(0, Math.ceil((fimEsc - Date.now()) / 1000))} s para escolher` : 'Escolha com calma'; if (tela === 'jogo' && !animando) relogioTxt(); }, 500);

/* ---------- partida ---------- */
const fila = []; let animando = false, montada = null, limite = 0, grana = [], ultCarta = null;
function recebe(sala, ev) {
  if (sala?.fase === 'jogo' || sala?.fase === 'fim') { fila.push([sala, ev]); return roda(); }
  fila.length = 0; S = sala; montada = null; if (F.open) fecha(); if (!sala) return inicio();
  if (sala.fase === 'espera') return pintaSala();
  const nova = tela !== 'escolha'; fimEsc = sala.resta == null ? 0 : Date.now() + sala.resta; mostra('escolha'); if (nova) olha(BONECOS.find(b => b.k === memo.le('boneco', 'caju')).nv <= (S.gente.find(g => g.id === euId())?.nivel || 1) ? memo.le('boneco', 'caju') : 'caju'); else pintaEscolha();
}
const cores = s => { const c = [0, 0]; return s.jogo.jog.map((p, i) => s.dupla ? DUPLA[p.time][c[p.time]++] : SOLO[i]); };
async function roda() {
  if (animando) return; animando = true;
  try { while (fila.length) { const [s, ev] = fila.shift(); limite = s.resta == null ? 0 : Date.now() + s.resta; const chave = s.lug.map(l => l.id).join() + s.jogo.ordem + JSON.stringify(s.jogo.tiros), velho = S; S = s;
    if (montada !== chave) { await monta(s, ev); if (S !== s) continue; montada = chave; if (!ev?.some(e => e.t === 'comeca')) { fim(); continue; } }
    if (ev && !document.hidden && fila.length < 6) for (const e of ev) { await anima(e, s, velho); if (S !== s) break; } else C.casasNaCena().forEach((c, j) => { if (c !== s.jogo.jog[j].casa && !s.jogo.jog[j].falido) C.leva(j, s.jogo.jog[j].casa); });
    if (S !== s) continue; // saiu da partida no meio da animação
    grana = s.jogo.jog.map(p => p.grana); antes = []; saldo = []; C.titulos(s.jogo.tit, cores(s), s.lug.map(l => l.enf?.includes('hotel'))); fim(); } }
  catch (x) { console.error(x); if (S?.jogo) erro('A internet falhou ao carregar a mesa. Feche e abra o jogo.'); /* quem saiu no meio da animação não vê aviso */ } finally { animando = false; if (S?.jogo) pinta(); }
}
async function monta(s) {
  $('bVou').textContent = 'Montando o tabuleiro…'; const c = cores(s); C.noite(enfs().includes('noite') && nivel(eu?.xp || 0) >= 40); await C.monta(s.jogo.jog.map((p, i) => ({ k: p.boneco, casa: p.casa, cor: c[i], enf: s.lug[i].enf, falido: p.falido }))); if (S !== s) return; if (F.open) fecha();
  grana = s.jogo.jog.map(p => p.grana); C.titulos(s.jogo.tit, c, s.lug.map(l => l.enf?.includes('hotel'))); mostra('jogo'); $('carta').hidden = true; C.setFoco(daVez(s.jogo)); chips();
}
const nome = j => j === meu() ? 'Você' : S.jogo.jog[j].nome, verbo = (j, a, b) => nome(j) + ' ' + (j === meu() ? a : b);
async function anima(e, s) {
  const chip = j => { C.setFoco(j); chips(j); };
  switch (e.t) {
    case 'comeca': { const ze = s.jogo.jog.findIndex(p => p.boneco === 'ze'); if (ze >= 0) { C.setFoco(ze); C.festa(ze, 'gota', 30); C.toca([196, 247, 294], { d: .6 }); avisa(`Lenda do Rio Sergipe: Zé Peixe chegou com ${nome(ze)}!`, 2600); await dorme(2200); } avisa('Ordem do menor dado: ' + s.jogo.ordem.map(nome).join(', '), 3500); await dorme(1800); break; }
    case 'dados': chip(e.j); $('carta').hidden = true; $('status').textContent = verbo(e.j, 'jogou', 'jogou') + ' os dados'; $('acoes').replaceChildren(); await C.rola(e.j, e.d); $('status').textContent = `${nome(e.j)}: ${e.d[0]} + ${e.d[1]} = ${e.d[0] + e.d[1]}` + (e.d[0] === e.d[1] ? ', dados iguais!' : ''); break;
    case 'anda': await C.anda(e.j, e.n); C.guardaDados(); mostraLugar(s.jogo.jog[e.j].casa === (e.de + e.n) % 40 ? s.jogo.jog[e.j].casa : (e.de + e.n) % 40, s); break;
    case 'carta': { const [t, v] = CARTAS[e.n], bom = v > 0 || t.startsWith('Habeas'), c = $('carta'), titulo = bom ? 'Sorte!' : 'Revés', valor = v ? (v > 0 ? 'Recebe ' : 'Paga ') + din(Math.abs(v)) : ''; c.hidden = true;
      await revela(e.n, { titulo, frase: t + '.', valor, quem: nome(e.j), bom, calmo, virou: () => { C.musica(bom); if (bom) C.festa(e.j, 'confete', 18); } });
      const f = el('figure'), d = el('canvas'); f.className = 'vista'; d.width = 300; d.height = 198; pintaCarta(d.getContext('2d'), e.n, 2.3, 300); f.append(d); c.replaceChildren(f, el('h3', titulo), el('p', t + '.')); if (valor) c.append(el('p', valor)); c.hidden = tela !== 'jogo'; break; }
    case 'recebe': grana[e.j] += e.v; chips(); C.toca([660, 880], { d: .12 }); avisa(`${verbo(e.j, 'recebeu', 'recebeu')} ${din(e.v)}: ${e.m}`); await dorme(700); break;
    case 'paga': grana[e.j] -= e.v; if (e.para !== null) grana[e.para] += e.v; chips(); C.toca([240], { d: .15, tipo: 'square', v: .06 }); avisa(`${verbo(e.j, 'pagou', 'pagou')} ${din(e.v)}` + (e.para !== null ? ` para ${nome(e.para)}` : '') + `: ${e.m}`); await dorme(800); break;
    case 'compra': grana[e.j] = s.jogo.jog[e.j].grana; chips(); C.titulos(s.jogo.tit, cores(s), s.lug.map(l => l.enf?.includes('hotel'))); C.toca([392, 523, 659], { d: .22 }); C.festa(e.j, 'confete', 14); avisa(`${verbo(e.j, 'comprou', 'comprou')} ${CASAS[e.c].n}`); await dorme(900); break;
    case 'construir': C.titulos(s.jogo.tit, cores(s), s.lug.map(l => l.enf?.includes('hotel'))); C.toca([330, 440], { d: .12 }); avisa(`${verbo(e.j, 'construiu', 'construiu')} ${e.n === 5 ? 'um hotel' : e.q > 1 ? e.q + ' casas' : 'uma casa'} em ${CASAS[e.c].n}`); if (e.n === 5 || e.q > 1) C.festa(e.j, 'confete', 14); await dorme(700); break;
    case 'venderCasa': avisa(`${verbo(e.j, 'vendeu', 'vendeu')} uma casa em ${CASAS[e.c].n}`); await dorme(450); break;
    case 'hipotecar': avisa(`${verbo(e.j, 'hipotecou', 'hipotecou')} ${CASAS[e.c].n}`); await dorme(450); break;
    case 'resgatar': avisa(`${verbo(e.j, 'resgatou', 'resgatou')} ${CASAS[e.c].n}`); await dorme(450); break;
    case 'vendeu': avisa(`${verbo(e.j, 'vendeu', 'vendeu')} bens para pagar a conta`); await dorme(450); break;
    case 'divida': avisa(`${verbo(e.j, 'precisa', 'precisa')} pagar ${din(e.v)}: ${e.m}`, 3000); await dorme(450); break;
    case 'preso': C.guardaDados(); avisa(`${verbo(e.j, 'foi', 'foi')} para a Detenção`); await C.leva(e.j, 10); break;
    case 'solto': avisa(`${verbo(e.j, 'saiu', 'saiu')} da Detenção`); await dorme(400); break;
    case 'recusou': avisa(`${verbo(e.j, 'recusou', 'recusou')} a proposta`); await dorme(400); break;
    case 'trocou': C.toca([392, 494, 587], { d: .25 }); avisa(`${nome(e.de)} e ${e.para === meu() ? 'você' : nome(e.para)} fecharam negócio`); await dorme(900); break;
    case 'faliu': C.toca([196, 147, 110], { d: .6 }); avisa(`${verbo(e.j, 'faliu', 'faliu')} e saiu da partida`, 3000); await C.some(e.j); await dorme(700);
      if (e.j === meu() && !s.jogo.fim) folha('faliu', 'Você faliu', el('p', treino ? 'Os robôs continuam a partida. Você pode assistir ou começar outra.' : 'Seu XP desta partida já está garantido, mesmo se você sair agora.'), acoesDe(bt(treino ? 'Sair do treino' : 'Sair e manter o XP', () => { fecha(); manda({ t: 'sair' }); }, 'ir'), bt('Assistir até o fim', fecha)));
      break;
    case 'vez': C.guardaDados(); $('carta').hidden = true; C.setFoco(e.j); if (e.j === meu()) { C.toca([523, 784], { d: .18 }); navigator.vibrate?.(40); } break;
    case 'denovo': avisa('Dados iguais: ' + verbo(e.j, 'joga', 'joga') + ' de novo'); break;
  }
}
// placar: retrato com o tempo da vez em volta, dinheiro que sobe ou desce à vista, fita com a cor de cada lugar e coroa de quem está mais rico
let antes = [], saldo = [];
function chips(vez) {
  const s = S, g = s.jogo, c = cores(s), v = vez ?? daVez(g), rico = g.jog.map((p, j) => p.falido ? -1 : patrimonio(g, j)), topo = Math.max(...rico), lider = rico.filter(x => x === topo).length === 1 ? rico.indexOf(topo) : -1, agora = Date.now();
  $('jogs').replaceChildren(...g.ordem.map(j => {
    const p = g.jog[j], l = s.lug[j], d = p.falido ? 0 : grana[j] ?? p.grana, t = Object.keys(g.tit).map(Number).filter(x => g.tit[x].d === j).sort((a, b) => a - b), b = bt('', () => ficha(j), 'jog' + (j === v && !g.fim ? ' vez' : '') + (p.falido ? ' fora' : '')), med = el('div', null, 'med'), m = new Image(), fita = el('div', null, 'fita'), din1 = el('b', p.falido ? 'Faliu' : mil(d));
    if (antes[j] !== undefined && antes[j] !== d && !p.falido) saldo[j] = { v: d - antes[j], t: agora }; antes[j] = d;
    m.src = `/m/t_${p.boneco}.webp`; m.alt = ''; med.append(m, el('i', MARCA[j])); b.style.setProperty('--cor', c[j]); fita.append(...t.map(x => { const q = el('u'); q.style.background = g.tit[x].h ? '#B9AE98' : CASAS[x].g !== undefined ? COR[CASAS[x].g] : '#7FB3C4'; return q; }));
    b.append(med, el('span', nome(j)), din1, fita); if (j === lider) med.append(el('div', null, 'coroa'));
    const q = saldo[j]; if (q && agora - q.t < 1700) { const x = el('s', (q.v > 0 ? '+' : '−') + mil(Math.abs(q.v)), q.v > 0 ? 'sobe' : 'desce'); x.style.animationDelay = (q.t - agora) + 'ms'; b.append(x); }
    const e = l.saiu ? 'saiu' : l.id !== null && !l.online ? 'sem sinal' : l.auto ? 'robô' : p.preso ? 'preso' : ''; if (e) b.append(el('em', e));
    b.setAttribute('aria-label', `${nome(j)}, ${p.falido ? 'faliu' : din(d)}, ${t.length} ${t.length === 1 ? 'lugar' : 'lugares'}${j === lider ? ', na frente' : ''}${e ? ', ' + e : ''}${j === v ? ', na vez' : ''}`); return b;
  })); tempoVez();
  const tot = g.modo === 'rapido' ? RODADAS.rapido : 0, r = Math.min(g.rodada, RODADAS[g.modo]), pl = $('rodada'), tx = g.fim ? 'Fim de jogo' : r === tot ? 'Última rodada!' : `Rodada ${r}${tot ? ' de ' + tot : ''}`;
  if (pl.textContent !== tx) pl.textContent = tx; pl.style.setProperty('--p', tot ? r / tot : 0); pl.classList.toggle('ultima', !g.fim && r === tot);
}
const tempoVez = () => { const m = document.querySelector('.jog.vez .med'); if (m) m.style.setProperty('--p', limite ? Math.max(0, Math.min(1, (limite - Date.now()) / 45e3)) : 1); };
// quem conduz a tela agora: botões do momento
const fim = () => { chips(); pinta(); };
function relogioTxt() { tempoVez(); const e = $('relogio'); if (e && limite && !(j0 => j0 >= 0 && (S.lug[j0].id === null || S.lug[j0].auto))(S.jogo.proposta ? S.jogo.proposta.para : daVez(S.jogo))) { const s = Math.max(0, Math.min(45, Math.ceil((limite - Date.now()) / 1000))); e.textContent = s < 60 ? s + ' s' : ''; e.classList.toggle('pouco', s <= 10); } }
const jogar = a => { $('acoes').querySelectorAll('button').forEach(b => b.disabled = true); setTimeout(() => $('acoes').querySelectorAll('button').forEach(b => b.disabled = false), 2500); manda({ t: 'jogar', n: S.jogo.n, a }); };
// por que não dá para negociar agora ('' = dá)
function naoTroca() {
  const g = S.jogo, j = meu(); return g.fim ? 'A partida acabou.' : j < 0 || g.jog[j].falido ? 'Você está só assistindo.' : g.proposta ? 'Já tem uma proposta na mesa.' : daVez(g) !== j ? 'Espere a sua vez para negociar.' : g.fase === 'comprar' ? 'Primeiro decida se compra este lugar.' : g.fase === 'divida' ? 'Primeiro resolva a dívida.' : ['rolar', 'livre'].includes(g.fase) ? '' : 'Agora não dá para negociar.';
}
function pinta() {
  if (animando && fila.length) return; const g = S.jogo, j = meu(), v = daVez(g), p = g.jog[j], A = [], st = $('status'), poe = (x, f, c) => A.push(bt(x, f, c)); st.replaceChildren();
  $('bTroca').setAttribute('aria-disabled', !!naoTroca()); $('bLugares').disabled = j < 0;
  if (g.fim) { st.textContent = 'Fim de jogo'; poe('Ver resultado', mostraFim, 'ir'); if (folhaNome !== 'fim' && fimVisto !== g) { fimVisto = g; mostraFim(); } else if (folhaNome === 'fim') mostraFim(); }
  else if (j >= 0 && S.lug[j].auto) { st.textContent = 'O robô está jogando por você'; poe('Voltar a jogar', () => manda({ t: 'voltei' }), 'ir'); }
  else if (g.proposta) { const q = g.proposta; if (q.para === j) { st.textContent = 'Você recebeu uma proposta'; poe('Ver proposta', verProposta, 'ir'); if (folhaNome !== 'proposta') verProposta(); } else { st.textContent = `${nome(q.para)} está pensando na proposta`; if (q.de === j) poe('Cancelar proposta', () => jogar({ t: 'recusar' })); } }
  else if (v !== j) { st.textContent = p?.falido ? `Você faliu, mas pode assistir. Vez de ${nome(v)}` : `Vez de ${nome(v)}`; if (g.fase === 'divida' && j >= 0 && !p.falido && S.dupla && mesmoTime(g, j, v)) { const x = g.divida.v - g.jog[v].grana; if (p.grana >= x) poe(`Ajudar a dupla com ${din(x)}`, () => jogar({ t: 'mandar', para: v, v: x }), 'ir'); } }
  else if (g.fase === 'rolar') { st.textContent = p.preso ? `Você está na Detenção, tentativa ${p.preso} de 3` : 'Sua vez!'; poe(p.preso ? 'Tentar dados iguais' : 'Jogar os dados', () => jogar({ t: 'rolar' }), 'ir dado'); if (p.preso) { if (p.habeas) poe('Usar Habeas Corpus', () => jogar({ t: 'habeas' })); if (p.grana >= FIANCA) poe(`Pagar fiança de ${din(FIANCA)}`, () => jogar({ t: 'fianca' })); } }
  else if (g.fase === 'comprar') { const c = p.casa; st.textContent = 'Este lugar está à venda'; mostraLugar(c, S); poe(`Comprar por ${din(CASAS[c].p)}`, () => jogar({ t: 'comprar' }), 'ir'); poe('Deixar passar', () => jogar({ t: 'naoComprar' })); }
  else if (g.fase === 'divida') { const d = g.divida; st.textContent = `Você deve ${din(d.v)} (${d.m}). Faltam ${din(d.v - p.grana)}`; poe('Vender ou hipotecar', lugares, 'ir'); poe('Resolver por mim', () => folha('resolver', 'Resolver a dívida', el('p', 'O jogo vende casas e hipoteca o que for preciso. Se nem assim der, você vai à falência e sai da partida.'), acoesDe(bt('Resolver', () => { fecha(); jogar({ t: 'resolver' }); }, 'ir'), bt('Voltar', fecha)))); }
  else {
    const o = g.obra ?? null, m = o !== null && maxObra(g, j, o), l = !m && Object.keys(g.tit).some(c => podeConstruir(g, j, +c));
    st.textContent = m ? 'Você caiu no seu terreno!' : l ? 'Pode construir, negociar ou passar' : o !== null && g.tit[o].c < 5 ? 'Seu terreno, mas falta dinheiro para melhorar' : 'Pode negociar ou passar a vez';
    if (m) poe('Melhorar o terreno', melhorar); else if (l) poe('Construir casas', lugares);
    if (o !== obraVista) { obraVista = o; if (m) melhorar(); }
    poe(g.iguais && !p.preso ? 'Jogar de novo' : 'Passar a vez', () => jogar({ t: 'passar' }), 'ir'); }
  if (g.obra == null) obraVista = null; if (folhaNome === 'obra' && (v !== j || g.fase !== 'livre' || !maxObra(g, j, g.obra))) fecha();
  if (!g.fim) { const r = el('span', ''); r.id = 'relogio'; st.append(r); relogioTxt(); } $('acoes').replaceChildren(...A);
  if (folhaNome === 'proposta' && !g.proposta) fecha(); if (folhaNome === 'lugares') lugares();
}
const acoesDe = (...b) => { const d = el('div', null, 'pilha'); d.style.marginTop = '14px'; d.append(...b); return d; };
let fimVisto = null;

/* ---------- lugares ---------- */
const linhas = l => { const d = el('dl'); for (const [a, b] of l) { const v = el('div'); v.append(el('dt', a), el('dd', b)); d.append(v); } return d; };
function fichaLugar(i, s) {
  const k = CASAS[i], t = s?.jogo.tit[i], f = []; if (k.g !== undefined) { const x = el('div', null, 'faixa'); x.style.background = COR[k.g]; f.push(x); }
  const o = FOTOS[i]; if (o) { const g = el('figure', null, 'vista'), m = el('img'); m.src = `/lugares/${i}.webp`; m.alt = o[3] ? 'Foto ilustrativa: ' + o[3] : 'Foto: ' + k.n; m.onerror = () => g.remove(); g.append(m, el('figcaption', (o[3] ? `Ilustrativa: ${o[3]}. ` : '') + `Foto: ${o[1]}, ${o[2]}`)); f.push(g); }
  const a = temArte(k, i); if (a) { const g = el('figure', null, 'vista'), c = el('canvas'), h = alturaArte(i); c.width = 500; c.height = h * 5; c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'Desenho: ' + k.n); desenha(c.getContext('2d'), a, 0, 0, 500, h); g.append(c); f.push(g); }
  f.push(el('h3', k.n));
  if (k.p) f.push(el('p', (k.c ? 'Companhia' : GRUPO[k.g]) + (t ? `, de ${nome(t.d) === 'Você' ? 'você' : nome(t.d)}${t.h ? ' (hipotecado, não cobra)' : ''}` : ', à venda'))); if (k.t) f.push(el('p', k.t)); if (k.s) f.push(el('p', 'Tire uma carta.'));
  if (k.g !== undefined) f.push(linhas([['Preço', din(k.p)], ['Aluguel', din(t && !t.h ? aluguel(s.jogo, i) : k.p * .15)], ['Cada casa', din(CASA[k.g])]])); else if (k.c) f.push(linhas([['Preço', din(k.p)], ['Cobra', String(k.m).replace('.', ',') + ' mil × dados'], ['Com as 6', 'dobra']])); return f;
}
function mostraLugar(i, s) { $('carta').replaceChildren(...fichaLugar(i, s)); $('carta').hidden = false; }
C.quandoTocar(i => { const f = fichaLugar(i, S), k = CASAS[i]; if (k.g !== undefined) { const t = el('table', null, 'tab'); ['Terreno', '1 casa', '2 casas', '3 casas', '4 casas', 'Hotel'].forEach((n, x) => { const r = t.insertRow(); r.insertCell().textContent = 'Aluguel: ' + n; r.insertCell().textContent = din(tabela(i)[x]); }); f.push(t, el('p', 'Com o grupo de cor completo e sem casas, o aluguel do terreno dobra.')); } const h = f.findIndex(x => x.tagName === 'H3'); f.splice(h, 1); folha('ficha', k.n, ...f, acoesDe(bt('Fechar', fecha))); });
function lugares() {
  const g = S.jogo, j = meu(), v = daVez(g) === j && !g.proposta && !S.lug[j].auto, l = Object.keys(g.tit).map(Number).filter(c => g.tit[c].d === j).sort((a, b) => a - b), alto = folhaNome === 'lugares' ? F.scrollTop : 0;
  const f = l.map(c => { const k = CASAS[c], t = g.tit[c], d = el('div', null, 'lote'), i = el('i'), x = el('div'), b = el('div'); i.style.background = k.g !== undefined ? COR[k.g] : '#7FB3C4'; x.append(el('b', k.n), el('small', t.h ? 'Hipotecado' : k.c ? `Cobra ${String(k.m).replace('.', ',')} mil × dados` : `${t.c === 5 ? 'Hotel' : t.c ? t.c + (t.c > 1 ? ' casas' : ' casa') : 'Sem casas'}, aluguel ${din(aluguel(g, c))}`));
    if (v) { if (podeConstruir(g, j, c) && g.fase !== 'divida') b.append(bt(`${t.c === 4 ? 'Hotel' : 'Casa'} ${mil(CASA[k.g])}`, () => jogar({ t: 'construir', c }))); if (podeVenderCasa(g, j, c)) b.append(bt(`Vender +${mil(CASA[k.g] / 2)}`, () => jogar({ t: 'venderCasa', c }))); if (podeHipotecar(g, j, c)) b.append(bt(`Hipotecar +${mil(k.p / 2)}`, () => jogar({ t: 'hipotecar', c }))); if (t.h && g.fase !== 'divida' && g.jog[j].grana >= resgate(c)) b.append(bt(`Resgatar ${mil(resgate(c))}`, () => jogar({ t: 'resgatar', c }))); }
    d.append(i, x, b); return d; });
  folha('lugares', 'Seus lugares', el('p', l.length ? `Você tem ${din(g.jog[j].grana)}. Caia no seu terreno para melhorar, ou complete uma cor para construir quando quiser.` : 'Você ainda não tem nenhum lugar. Caia numa casa livre para comprar.'), ...f, acoesDe(bt('Fechar', fecha))); F.scrollTop = alto;
}
$('bLugares').onclick = lugares;
// caiu no próprio terreno: pergunta se quer melhorar e quantas casas de uma vez
let obraVista = null;
const obraTxt = n => n === 5 ? 'Hotel' : n === 0 ? 'Só o terreno' : n + (n > 1 ? ' casas' : ' casa');
function melhorar() {
  const g = S.jogo, j = meu(), c = g.obra, k = CASAS[c], t = g.tit[c], m = maxObra(g, j, c), d = el('div', null, 'obra');
  for (let q = 1; q <= 5 - t.c; q++) { const b = bt('', () => { fecha(); jogar({ t: 'construir', c, q }); }); b.disabled = q > m; b.append(el('b', t.c + q === 5 ? 'Fazer hotel' : `Mais ${q} ${q > 1 ? 'casas' : 'casa'}`), el('span', 'Custa ' + din(q * CASA[k.g])), el('small', q > m ? 'Falta dinheiro' : 'Aluguel vai para ' + din(tabela(c)[t.c + q]))); d.append(b); }
  const f = fichaLugar(c, S).find(x => x.tagName === 'FIGURE'), dica = memo.le('dicaObra') ? [] : [el('p', 'Dica: quase sempre vence quem constrói. Cada casa faz o aluguel subir muito, então melhore sempre que sobrar dinheiro.')]; memo.poe('dicaObra', true);
  folha('obra', 'Quer melhorar seu terreno?', ...(f ? [f] : []), el('p', `${k.n}: ${obraTxt(t.c).toLowerCase()}, aluguel de ${din(aluguel(g, c))}. Você tem ${din(g.jog[j].grana)}.`), ...dica, d, acoesDe(bt('Agora não', fecha)));
}
function ficha(j) { const g = S.jogo, p = g.jog[j], l = Object.keys(g.tit).map(Number).filter(c => g.tit[c].d === j); folha('ficha', nome(j), ...(S.lug[j].foto ? [imagem(fotoUrl(S.lug[j].foto), 'foto grande')] : []), linhas([['Dinheiro', din(p.grana)], ['Patrimônio', din(patrimonio(g, j))], ['Lugares', String(l.length)]]), ...l.map(c => { const o = el('div', null, 'opc'), i = el('i'); i.style.background = CASAS[c].g !== undefined ? COR[CASAS[c].g] : '#7FB3C4'; o.append(i, el('span', CASAS[c].n), el('small', g.tit[c].h ? 'hipotecado' : g.tit[c].c === 5 ? 'hotel' : g.tit[c].c ? g.tit[c].c + ' casa(s)' : '')); return o; }), acoesDe(...(S.dupla && j !== meu() && meu() >= 0 && mesmoTime(g, j, meu()) && daVez(g) === meu() && !g.proposta && !p.falido ? [bt('Mandar dinheiro', () => mandar(j), 'ir')] : []), bt('Fechar', fecha))); }
function mandar(j) { const i = el('input'); i.type = 'number'; i.inputMode = 'numeric'; i.min = 1; i.max = Math.floor(S.jogo.jog[meu()].grana); i.id = 'vMandar'; const l = el('label', `Quanto, em milhares? Você tem ${mil(S.jogo.jog[meu()].grana)}.`); l.htmlFor = 'vMandar'; folha('mandar', 'Mandar dinheiro para ' + nome(j), l, i, acoesDe(bt('Mandar', () => { const v = Math.floor(+i.value); if (v > 0) { fecha(); jogar({ t: 'mandar', para: j, v }); } }, 'ir'), bt('Voltar', fecha))); }

/* ---------- negociar ---------- */
function troca() {
  const g = S.jogo, j = meu(), outros = g.ordem.filter(x => x !== j && !g.jog[x].falido); let para = outros[0]; const dou = new Set(), quero = new Set(); let lado = 1;
  const desenha = () => { const lista = (d, set) => Object.keys(g.tit).map(Number).filter(c => g.tit[c].d === d && !temCasa(g, c)).map(c => { const l = el('label', null, 'opc'), x = el('input'), i = el('i'); x.type = 'checkbox'; x.checked = set.has(c); x.onchange = () => x.checked ? set.add(c) : set.delete(c); i.style.background = CASAS[c].g !== undefined ? COR[CASAS[c].g] : '#7FB3C4'; l.append(x, i, el('span', CASAS[c].n), el('small', mil(CASAS[c].p) + (g.tit[c].h ? ', hipotecado' : ''))); return l; });
    const ab = el('div', null, 'abas'); ab.append(...outros.map(o => { const b = bt(nome(o), () => { para = o; quero.clear(); desenha(); }); b.setAttribute('aria-pressed', o === para); return b; }));
    const A = lista(para, quero), B = lista(j, dou), sd = el('div', null, 'abas'), vl = el('input'), lb = el('label', 'Dinheiro na proposta, em milhares (opcional)'); vl.type = 'number'; vl.inputMode = 'numeric'; vl.min = 0; vl.id = 'vTroca'; vl.value = valor; vl.oninput = () => valor = vl.value; lb.htmlFor = 'vTroca';
    sd.append(...[['Eu pago', 1], ['Eu recebo', 0]].map(([t, x]) => { const b = bt(t, () => { lado = x; desenha(); }); b.setAttribute('aria-pressed', lado === x); return b; }));
    folha('troca', 'Negociar', ab, el('h3', `Quero de ${nome(para)}`), ...(A.length ? A : [el('p', 'Nenhum lugar livre para negociar.')]), el('h3', 'Dou em troca'), ...(B.length ? B : [el('p', 'Você não tem lugar livre para negociar.')]), lb, vl, sd, acoesDe(bt('Fazer proposta', () => { const v = Math.max(0, Math.floor(+valor || 0)); if (!dou.size && !quero.size) return avisoFolha('Escolha ao menos um lugar.'); fecha(); jogar({ t: 'propor', p: { para, dou: [...dou], quero: [...quero], douG: lado ? v : 0, queroG: lado ? 0 : v } }); }, 'ir'), bt('Voltar', fecha))); };
  let valor = ''; desenha();
}
const avisoFolha = t => { F.querySelector('.msg')?.remove(); F.append(el('p', t, 'msg')); };
$('bTroca').onclick = () => naoTroca() ? avisa(naoTroca(), 2600) : troca();
function verProposta() {
  const q = S.jogo.proposta, l = (t, cs, v) => [el('h3', t), ...cs.map(c => { const o = el('div', null, 'opc'), i = el('i'), k = CASAS[c]; i.style.background = k.g !== undefined ? COR[k.g] : '#7FB3C4'; o.append(i, el('span', k.n), el('small', mil(k.p) + (S.jogo.tit[c]?.h ? ', hipotecado' : ''))); return o; }), ...(v ? [el('div', din(v), 'opc')] : []), ...(!cs.length && !v ? [el('p', 'Nada')] : [])];
  folha('proposta', `Proposta de ${nome(q.de)}`, ...l('Você recebe', q.dou, q.douG), ...l('Você entrega', q.quero, q.queroG), acoesDe(bt('Aceitar', () => { fecha(); jogar({ t: 'aceitar' }); }, 'ir'), bt('Recusar', () => { fecha(); jogar({ t: 'recusar' }); })));
}

/* ---------- fim ---------- */
// de onde veio o patrimônio, para a pessoa entender por que ganhou ou perdeu
function riqueza(g, j) {
  const l = Object.entries(g.tit).filter(([, t]) => t.d === j), casas = l.reduce((v, [c, t]) => v + (t.c ? t.c * CASA[CASAS[c].g] / 2 : 0), 0), n = l.length;
  return [`dinheiro ${mil(g.jog[j].grana)}`, n && `${n} ${n > 1 ? 'lugares' : 'lugar'} ${mil(patrimonio(g, j) - g.jog[j].grana - casas)}`, casas && `casas ${mil(casas)}`].filter(Boolean).join(' · ');
}
function mostraFim() {
  const g = S.jogo, j = meu(), w = g.fim.venc, eu1 = w.includes(j), t = el('table', null, 'tab'); g.fim.ordem.forEach((x, i) => { const r = t.insertRow(); const quem = r.insertCell(); quem.textContent = `${i + 1}º ${nome(x)}`; if (!g.jog[x].falido) quem.append(el('small', riqueza(g, x))); r.insertCell().textContent = g.jog[x].falido ? `faliu na rodada ${g.jog[x].falido}` : din(patrimonio(g, x)); });
  const f = [el('p', `${S.modo === 'rapido' ? 'Partida rápida' : 'Partida completa'}${S.dupla ? ' em duplas' : ''}, ${g.fim.rodada} rodadas`), t], P = S.premios?.[j];
  if (treino) f.push(el('p', token ? 'Treino não dá XP. Crie uma sala para subir de nível.' : 'Crie uma conta para jogar com amigos, ganhar XP e liberar bonecos.'));
  else if (P) { if (!P.fora) { const x = el('table', null, 'tab'); for (const [a, b] of [['Terminar a partida', P.base], ['Colocação', P.lugar], ['Feitos (grupo, hotel, falência)', P.feitos], ['Multiplicador', '× ' + P.mult.toFixed(2).replace('.', ',')], ['XP ganho', '+' + P.total]]) { const r = x.insertRow(); r.insertCell().textContent = a; r.insertCell().textContent = b; } f.push(x); } const a = nivel(P.antes), n = nivel(P.depois), nov = BONECOS.filter(b => b.nv > a && b.nv <= n), en = Object.values(ENF).filter(([v]) => v > a && v <= n); if (eu) eu.xp = P.depois; if (n > a) f.push(el('h3', `Você subiu para o nível ${n}!`)); for (const b of nov) { const o = el('div', null, 'opc'), m = new Image(); m.src = `/m/t_${b.k}.webp`; m.alt = ''; m.height = 48; o.append(m, el('span', b.n + ' liberado!')); f.push(o); } for (const [, x] of en) f.push(el('div', x + ' liberado!', 'opc')); } else f.push(el('p', 'Somando o XP…'));
  const dono = S.dono === euId(); folha('fim', w.length > 1 && !S.dupla ? 'Empate!' : S.dupla ? (eu1 ? 'Sua dupla venceu!' : `${w.map(nome).join(' e ')} venceram`) : eu1 ? 'Você venceu!' : `${nome(w[0])} venceu`, ...f, acoesDe(dono ? bt('Jogar de novo', () => manda({ t: 'denovo' }), 'ir') : el('p', 'Quem criou a sala pode começar outra partida.'), bt('Ver o tabuleiro', () => fecha()), bt('Sair', () => { fecha(); manda({ t: 'sair' }); })));
  if (eu1 && !festejou.has(g)) { festejou.add(g); C.festa(j, 'confete', 40); C.toca([523, 659, 784, 1046], { d: .7 }); }
}
const festejou = new WeakSet();

/* ---------- mais: frases, som, regras, bonecos, admin ---------- */
$('bVista').onclick = e => { const b = e.currentTarget, v = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', v); b.lastChild.textContent = v ? 'De perto' : 'Ver tudo'; C.setTudo(v); if (v) $('carta').hidden = true; };
const frase = m => { const j = S?.lug?.findIndex(l => l.id === m.id); if (j >= 0) avisa(`${nome(j)}: ${FRASES[m.n]}`, 2800); };
// sair, pelo botão ou pelo Voltar do Android: diz o que se perde. Devolve false quando não há nada a perder
function pedeSair() {
  if (!S) return false; const g = S.jogo;
  folha('sair', g ? 'Sair da partida?' : 'Sair da sala?', el('p', treino ? 'O treino termina aqui.' : !g ? 'Você deixa esta sala.' : g.fim || g.jog[meu()]?.falido ? 'Seu XP já está garantido.' : 'Um robô joga no seu lugar e você fica sem o XP desta partida.'), acoesDe(bt(g ? 'Sair da partida' : 'Sair da sala', () => { fecha(); manda({ t: 'sair' }); }, 'ir'), bt(g ? 'Continuar jogando' : 'Ficar', fecha)));
  return true;
}
// Voltar do Android: fecha o que estiver aberto ou pergunta, em vez de sair do jogo no meio da partida.
// O navegador só respeita uma entrada do histórico criada depois de um toque, por isso ela é posta no clique.
let voltaPronta = history.state?.volta === 1;
addEventListener('click', () => { if (!voltaPronta) { voltaPronta = true; history.pushState({ volta: 1 }, ''); } }, true);
addEventListener('popstate', () => {
  voltaPronta = false;
  const d = document.querySelector('dialog[open]');
  if (d) d.close(); else if (!pedeSair()) history.back();
});
function rotuloSom() { const s = memo.le('som', true); $('somOnda').toggleAttribute('hidden', !s); $('somX').toggleAttribute('hidden', s); $('bSom').setAttribute('aria-label', s ? 'Desligar o som' : 'Ligar o som'); }
$('bSom').onclick = () => { const s = !memo.le('som', true); memo.poe('som', s); C.setSom(s); rotuloSom(); if (s) C.toca([392, 523]); }; rotuloSom();
$('bMais').onclick = () => { const fr = el('div', null, 'frases'); fr.append(...FRASES.map((x, n) => bt(x, () => { fecha(); manda({ t: 'frase', n }); }))); const g = S.jogo; folha('mais', `Rodada ${Math.min(g.rodada, RODADAS[g.modo])}${g.modo === 'rapido' ? ' de ' + RODADAS.rapido : ''}`, ...(treino ? [] : [el('h3', 'Falar com a mesa'), fr]), acoesDe(bt('Qualidade do jogo', qualidade), bt('Como se joga', regras), bt('Sair da partida', pedeSair), bt('Fechar', fecha))); };
function regras() {
  const p = (h, ...t) => [el('h3', h), ...t.map(x => { const e = el('p', x); e.style.marginTop = '6px'; return e; })];
  folha('regras', 'Como se joga', ...p('Objetivo', 'Compre lugares, cobre aluguel e termine com o maior patrimônio. No rápido, vence quem estiver mais rico depois de 20 rodadas. No completo, quem sobrar.'), ...p('Na sua vez', 'Jogue os dados e ande. Caiu num lugar livre? Pode comprar. Tem dono? Paga aluguel. Dados iguais dão outra jogada, mas três vezes seguidas levam à Detenção.', 'Quem tira o menor número nos dados começa. Para compensar, cada um na fila começa com $ 150.000 a mais que o anterior. Cada volta pelo Início rende $ 200.000.'), ...p('Casas e hotéis', 'Caiu num terreno seu? O jogo pergunta se quer melhorar e quantas casas de uma vez: até 4 e depois um hotel. O aluguel sobe muito.', 'Com todos os lugares de uma cor, o aluguel do terreno vazio dobra e você constrói em qualquer vez sua, por igual, em Lugares.'), ...p('Sem dinheiro', 'Venda casas ao banco pela metade ou hipoteque. Para resgatar, paga a metade do preço mais 20%. Se nada resolver, é falência.'), ...p('Detenção', `Saia com dados iguais, com a carta Habeas Corpus ou pagando $ 50.000. Na terceira tentativa a fiança é cobrada.`), ...p('Duplas', 'Cada um tem a própria carteira, mas não paga aluguel ao parceiro. Lugares da mesma cor somam para os dois. Na sua vez, toque no parceiro para mandar dinheiro.'), ...p('Tempo', 'São 45 segundos por decisão. Se passar, um robô joga até você voltar.'), acoesDe(bt('Fechar', fecha)));
}
$('bRegras').onclick = regras;
function qualidade() {
  const d = el('div', null, 'obra'), at = C.qualidade(); [[2, 'Alta', 'Tudo se mexe: mar, carros e gente, com sombras'], [1, 'Média', 'Mar e carros se mexem; as pessoas ficam paradas'], [0, 'Baixa', 'A mais leve: tudo parado e sem casinhas']].forEach(([q, n, t]) => { const b = bt('', () => { memo.poe('qualidade', q); C.setQualidade(q, true); qualidade(); }); b.setAttribute('aria-pressed', q === at); b.append(el('b', n), el('span', q === at ? '✓ em uso' : ''), el('small', t)); d.append(b); });
  const l = el('label', null, 'opc'), x = el('input'); x.type = 'checkbox'; x.checked = calmo; x.onchange = () => { calmo = x.checked; memo.poe('calmo', calmo); C.setCalmo(calmo); document.documentElement.classList.toggle('calmo', calmo); };
  l.append(x, el('span', 'Reduzir movimento'), el('small', 'pulos e viradas curtos'));
  folha('qualidade', 'Qualidade do jogo', el('p', 'Se o jogo travar ou o celular esquentar, escolha uma mais baixa. Fica salvo neste aparelho.'), d, l, acoesDe(bt('Fechar', fecha)));
}
for (const b of document.querySelectorAll('.bQualidade')) b.onclick = qualidade;
function album() { const n = nivel(eu.xp), d = el('div', null, 'album'), ligados = enfs(); d.append(...BONECOS.map(b => { const x = bt('', () => folha('boneco', b.n, Object.assign(new Image(), { src: `/m/t_${b.k}.webp`, alt: '', height: 120, style: 'display:block;margin:auto' }), el('p', b.d), ...(HISTORIA[b.k] ? [el('h3', b.k === 'ze' ? 'Lenda do Rio Sergipe' : 'A história'), el('p', HISTORIA[b.k])] : []), ...(b.nv > n ? [el('h3', `Libera no nível ${b.nv}`)] : []), acoesDe(bt('Voltar', album))), b.nv > n ? 'preso' : ''), m = new Image(); m.src = `/m/t_${b.k}.webp`; m.alt = ''; x.append(m, el('span', b.n)); if (b.nv > n) x.append(el('small', 'Nível ' + b.nv)); return x; }));
  folha('album', 'Meus bonecos', d, el('h3', 'Enfeites'), ...Object.entries(ENF).map(([k, [v, t]]) => { const l = el('label', null, 'opc'), x = el('input'); x.type = 'checkbox'; x.disabled = n < v; x.checked = n >= v && ligados.includes(k); x.onchange = () => memo.poe('enf', x.checked ? [...enfs(), k] : enfs().filter(e => e !== k)); l.append(x, el('span', t), el('small', n < v ? 'nível ' + v : '')); return l; }), acoesDe(bt('Fechar', fecha))); }
$('bAlbum').onclick = album;
// perfil: apelido e foto (enviada, reduzida aqui mesmo, ou o retrato de um boneco)
async function reduz(f) { const b = await createImageBitmap(f), n = Math.min(b.width, b.height), c = el('canvas'); c.width = c.height = 256; c.getContext('2d').drawImage(b, (b.width - n) / 2, (b.height - n) / 2, n, n, 0, 0, 256, 256); return c.toDataURL('image/jpeg', .82); }
function perfil() {
  let foto = eu.foto, nova = null; const m = imagem(fotoUrl(foto), 'foto grande'), l = el('label', 'Apelido, até 16 letras'), i = el('input'), g = el('div', null, 'retratos'), a = el('input'), r = el('p', '', 'msg'), marca = () => [...g.children].forEach(b => b.setAttribute('aria-pressed', !nova && b.dataset.k === foto));
  i.id = 'apelido'; i.maxLength = 16; i.autocomplete = 'nickname'; i.value = eu.apelido || ''; i.placeholder = eu.usuario; l.htmlFor = i.id; a.type = 'file'; a.accept = 'image/*'; a.hidden = true;
  a.onchange = async () => { if (!a.files[0]) return; r.textContent = ''; try { nova = await reduz(a.files[0]); m.src = nova; marca(); } catch { r.textContent = 'Não consegui abrir essa foto. Tente uma JPG ou PNG.'; } a.value = ''; };
  g.append(...BONECOS.map(b => { const x = bt('', () => { foto = b.k; nova = null; m.src = fotoUrl(foto); marca(); }), y = imagem(fotoUrl(b.k)); y.alt = b.n; y.loading = 'lazy'; x.dataset.k = b.k; x.append(y); return x; })); marca();
  const s = bt('Salvar perfil', async () => { s.disabled = true; r.textContent = ''; try { eu = await chama('/api/perfil', { apelido: i.value, ...(nova ? { imagem: nova.split(',')[1] } : { foto }) }); fecha(); inicio(); } catch (x) { r.textContent = x.message; s.disabled = false; } }, 'ir');
  folha('perfil', 'Seu perfil', m, bt('Enviar foto', () => a.click()), a, l, i, el('h3', 'Ou use um personagem'), g, r, acoesDe(s, bt('Voltar', fecha)));
}
$('bPerfil').onclick = perfil;
$('bAdmin').onclick = async () => { const p = el('p', 'Carregando…'), i = el('input'), l = el('label', 'Usuário ou e-mail do jogador'), r = el('p', '', 'msg'); i.id = 'aLogin'; i.autocapitalize = 'none'; l.htmlFor = 'aLogin'; folha('admin', 'Administrador Master', p, l, i, r, acoesDe(bt('Gerar senha provisória', async () => { try { const d = await chama('/api/admin/senha', { login: i.value }); r.textContent = `Senha provisória de ${d.usuario}: ${d.provisoria}. Vale 48 horas e só aparece agora.`; } catch (x) { r.textContent = x.message; } }, 'ir'), bt('Apagar foto e apelido', async () => { try { const d = await chama('/api/admin/foto', { login: i.value }); r.textContent = `Foto e apelido de ${d.usuario} apagados.`; } catch (x) { r.textContent = x.message; } }), bt('Fechar', fecha))); try { const d = await chama('/api/admin/resumo'); p.textContent = `${d.jogadores} jogadores, ${d.partidas} partidas terminadas, ${d.salas} salas abertas e ${d.online} pessoas online.`; } catch (x) { p.textContent = x.message; } };

/* ---------- PWA: avisa da versão nova só fora da partida ---------- */
let novo = null, adiou = false; const versaoNova = () => $('fxVersao').hidden = !novo || adiou || !['entrada', 'inicio'].includes(tela);
if ('serviceWorker' in navigator) { const tinha = !!navigator.serviceWorker.controller; let ja = false; navigator.serviceWorker.addEventListener('controllerchange', () => { if (tinha && !ja) { ja = true; location.reload(); } }); navigator.serviceWorker.register('/sw.js').then(r => { const ve = () => { if (r.waiting && navigator.serviceWorker.controller) { novo = r.waiting; versaoNova(); } }; ve(); r.addEventListener('updatefound', () => r.installing?.addEventListener('statechange', ve)); const busca = () => document.hidden || r.update().catch(() => {}); setInterval(busca, 3e5); document.addEventListener('visibilitychange', busca); }).catch(() => {}); }
$('bAtualizar').onclick = () => { $('bAtualizar').textContent = 'Atualizando…'; novo.postMessage('atualizar'); }; $('bDepois').onclick = () => { adiou = true; versaoNova(); };

/* ---------- abre ---------- */
$('abreBarra').style.transform = 'scaleX(.6)'; await C.mapa(); $('abreBarra').style.transform = 'scaleX(1)';
if (token) { conecta(); await Promise.race([new Promise(r => chegou = r), dorme(6000)]); if (!tela) eu ? inicio() : mostra('entrada'); } else { mostra('entrada'); if (new URLSearchParams(location.search).has('sala')) $('msgLogin').textContent = 'Entre ou crie uma conta para jogar nesta sala.'; }
$('abrindo').hidden = true;
if (location.hostname === 'localhost') window.__t = { C, S: () => S, fila, get animando() { return animando; } };
