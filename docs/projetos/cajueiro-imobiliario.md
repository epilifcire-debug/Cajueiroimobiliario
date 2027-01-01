# Cajueiro Imobiliário
Status: aprovado pelo Eric nas regras, nos lugares, nos bonecos e na prévia 3D (26/12/2026); construído na v1.0.0

## Problema e objetivo
Jogo de tabuleiro 3D online, no estilo de comprar lugares e cobrar aluguel, com 40 casas de Aracaju. De 2 a 4 pessoas, cada uma no seu celular (retrato). Deu certo quando quatro pessoas entram por código, jogam até o fim, sobrevivem a queda de internet e ganham XP.

A cada 10 segundos o jogador rola, anda, decide (comprar, construir, negociar) ou vê o outro fazer isso. Volta por causa de XP, 50 níveis e 14 bonecos.

## Fora do escopo
Passe pago, loja, ranking, chat livre, app nas lojas, espectador, matchmaking com desconhecidos.

## Como funciona
1. **Abrir:** "Jogar sem conta" (contra 3 robôs, no próprio aparelho, sem XP) ou entrar (usuário ou e-mail + senha, ou Google).
2. **Início:** nível, criar sala, entrar por código.
3. **Sala:** quem criou escolhe rápido (20 rodadas) ou completo (até sobrar um; trava de 150 rodadas), individual ou duplas, e põe ou tira robôs. Duplas são sempre 4: robôs completam; times escolhidos ou sorteados.
4. **Boneco:** 30 s para escolher sem repetir; quem demora recebe um sorteado. Só visual. Liberados por nível.
5. **Partida:** servidor sorteia, confere e transmite. 45 s por decisão (30 s para responder proposta); passou, o robô joga até a pessoa voltar. O robô no lugar de gente nunca propõe nem aceita negócio.
6. **Fim:** classificação, XP detalhado, nível novo e boneco liberado; jogar de novo na mesma sala.

Regras e números: `public/regras.js` e `public/dados.js`. Resumo: menor dado começa; compra só ao cair; sem leilão; aluguel 15/30/75/180/375/480/600% do preço (terreno, grupo, 1 a 4 casas, hotel); casa ao cair no próprio terreno, ou a qualquer vez com o grupo de cor completo e por igual; três duplas, casa ou carta levam à Detenção; hipoteca = metade, resgate +20%; falido entrega o dinheiro ao credor e os títulos voltam ao banco. Em duplas: carteiras separadas, parceiro não paga aluguel, grupo e companhias somam, ajuda em dinheiro na vez de quem manda ou quando o parceiro está em dívida.

Dívida: abre um painel para vender casa, hipotecar ou "resolver por mim" (vende o que precisar; se não der, é falência). Só vai à falência depois de vender tudo.

XP: 100 por terminar (falir antes da rodada 10 zera isso), +50/+30/+15 por colocação ou +50/+15 por dupla, +10 por feito (grupo, hotel, falir alguém). Multiplicador: completa individual 1,4; completa dupla 1,1; rápida 0,7; rápida dupla 0,77; metade quando só há uma pessoa na mesa; abandono, 0. Abandono é tocar em Sair antes do fim, ou estar sem conexão no fim com o robô no lugar. Quem já faliu pode sair sem perder. Nível n→n+1 custa 100+5(n−1).

Estados de tela: carregando com barra real, sem conexão, sala não encontrada, sala cheia, partida que já começou, 3D não abriu, 404, versão nova (nunca no meio da partida).

## Dados e permissões
Postgres `efcsys` da Shard, schema próprio `cajueiro` (não toca em nenhum outro):
- `usuarios`: usuário, e-mail opcional, senha (hash), google_sub, admin, xp, versao (derruba sessões), provisoria_ate.
- `codigos_senha`: hash do código, validade, tentativas, usado.
- `partidas` e `participacoes`: uma linha por partida e por lugar (boneco, se venceu, XP). O `id` nasce com a mesa: gravar duas vezes não paga XP duas vezes.
- `salas`: partida em andamento em JSON, para sobreviver a reinício. Apagada no fim.

Quem altera: só o servidor. A pessoa lê e altera a própria conta. Admin Master vê totais e gera senha provisória. Admin nunca nasce de e-mail digitado: só de e-mail confirmado (Google ou código) igual a `ADMIN_EMAIL`.

Senha: código de 6 números por e-mail (10 min, 5 erros, 3 por hora por conta, 10 por IP, só hash no banco, resposta sempre igual). Sem e-mail, provisória de 6 números do Admin (48 h, troca obrigatória).

Perfil (v1.1.0): apelido de 2 a 16 letras (não é único e não serve para entrar) e foto. A foto é o retrato de um dos 14 personagens, liberados para todos, ou uma imagem reduzida no aparelho para 256 px em JPEG de até 60 KB, guardada em `fotos`. Trocar apaga a anterior. O Admin Master pode apagar foto e apelido de alguém. Sem revisão dos peixinhos: feito direto, a pedido.

## Onde mexer
- `public/regras.js`: regras puras (servidor, treino e testes). `public/dados.js`: casas, cartas, bonecos.
- `server.mjs`: HTTP, login, salas, relógio, robôs, XP, WebSocket.
- `public/cena.js`: 3D. `public/app.js`: telas. `public/index.html`, `sw.js`, `404.html`, `offline.html`.
- `test/regras.mjs`, `test/online.mjs`, `db/001_inicial.sql`, `lib/db.mjs` (modelo da skill postgres), `lib/conta.mjs`, `Dockerfile`.
- Origem: servidor e login do repo `estica` (v0.3.4); cena da prévia 3D aprovada; three.js 0.170 em `public/vendor`.
- Variáveis: `DATABASE_URL`, `SESSION_SECRET`, `ADMIN_EMAIL`, `GOOGLE_CLIENT_ID`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USUARIO`, `SMTP_SENHA`, `EMAIL_REMETENTE`, `PORT`.
- Shard: 1 app, 512 MB, 1 vCPU.

## Decisões
- Reaproveitar servidor, login e salas do Estica em vez de biblioteca de jogo online: já está em produção e é pequeno.
- Regras em um arquivo puro: o mesmo código testa, treina e confere.
- Estado inteiro enviado a cada jogada (poucos KB) mais a lista de acontecimentos para animar: quem reconecta não precisa de nada especial.
- Um processo só, salas na memória com cópia no banco a cada vez: cabe em 512 MB. Dois processos exigiriam outra coisa.
- Zé Peixe é homenagem, sem cobrança. Restrição de produto, não técnica.

## Riscos e como voltar atrás
- Banco dividido com outros apps: pool de 5, schema próprio, nada de `drop`.
- Deploy no meio de partida: volta do último começo de vez.
- Google e e-mail dependem de cadastro do Eric; sem isso, usuário e senha funcionam.
- Voltar: publicar o commit anterior; o esquema só ganha coluna.

## Testes de aceite
1. Mil partidas automáticas por modo sem travar nem dinheiro negativo.
2. Quatro clientes de verdade: sala, boneco sem repetir, partida até o fim, XP gravado uma vez.
3. Jogada fora da vez, proposta torta, valor negativo e mensagem malformada são recusados.
4. Servidor reinicia no meio e a partida volta.
5. Tela em 375 e 1280 px, sem erro no console.
6. `/health` e 404 na Shard.

## Revisão dos peixinhos
Três revisores sem memória da conversa, em 26/12/2026. Tudo o que era BLOQUEIA foi corrigido e virou teste.
- Ajuda da dupla na fiança movia o boneco de quem pagou → corrigido.
- Proposta com título repetido ou de outro tipo enganava o robô → só inteiros.
- Toque atrasado aceitava outra proposta e reenvio repetia pagamento → cada jogada leva o número da mesa que a pessoa viu; número velho é ignorado.
- Estado enviado mostrava a ordem das cartas → `baralho` não sai do servidor.
- Aceite que falhava sumia com a proposta sem avisar → ajuda em dinheiro bloqueada com proposta aberta e aviso "recusou".
- Robô no lugar de gente negociava → `noLugarDeGente`.
- XP em dobro e relógio esticado → transação única com id da partida; construir ou hipotecar não renova o tempo.
- Provisória de 6 números sem limite → 8 tentativas por conta em 15 min e a provisória morre com 5 erros.
- Mesa inválida, falências na mesma rodada, robô insistente → corrigidos.
- "Bilhete por e-mail confirmado" em coluna própria → recusado: quem recebe o código prova o e-mail na hora, e é aí que o admin é dado.

Aceito como está: pessoa conectada que deixa o robô jogar até o fim ganha XP.

## Versão 1.2.0 (26/12/2026)
- **Construção** (pedido do Eric): ao cair no próprio terreno o jogo pergunta se quer melhorar e quantas casas de uma vez, sem precisar do grupo de cor. Com o grupo completo continua valendo construir em qualquer vez, por igual, e o aluguel do terreno vazio dobra. Casas são vendidas, e o lugar negociado ou hipotecado, sem depender dos outros da mesma cor. Em 200 partidas de robôs, falências no rápido foram de 1,4 para 1,9 por partida e o completo ficou cerca de 5 rodadas mais curto.
- **Fotos** nas 28 casas e na carta do lugar, da Wikimedia Commons; crédito em `FOTOS` (dados.js) e `/creditos.html`. Seis são ilustrativas por falta de foto livre do lugar: Orlinha, Paróquia São José, Aruana, Orla do Pôr do Sol, Catamarã e Feira do Turista.
- **Centro**: `public/maquetes.js` (miniaturas numa malha só) e a árvore 3D do Eric em duas versões leves (`m/arvore_g.json`, `m/arvore_m.json`).

## Versão 1.3.0 (26/12/2026)
- **Centro vivo**: `agua.js` (rio e mar com ondas e espuma), `vida.js` (ruas, carros, ônibus e pessoas; cada quadra tem a sua volta, sempre à direita), casario, coqueiros, casas, hotéis e dados refeitos. Som de ondas por código, dentro do botão de som.
- **Casas sem lugar** têm desenho próprio em `desenhos.js`. A Receita Federal usa um leão: o símbolo oficial é marca do governo.
- **Qualidade** (`setQualidade` em `cena.js`): Alta, Média e Baixa, salva no aparelho. Sem escolha, o jogo desce um nível sozinho abaixo de 30 quadros por segundo.
- **Placar e painel** refeitos: anel do tempo da vez, coroa de quem está mais rico, fita com a cor dos lugares e o valor que entra ou sai.

## Versão 1.4.0 (26/12/2026)
- **Cartas** (`public/cartas.js`): uma cena animada por carta, na ordem de `CARTAS`, desenhada por código. A carta mostra o verso, vira e fica 4 s (tocar fecha antes); depois resta o painel com o desenho parado. `DURA.carta` acompanha esse tempo. Sorte toca fanfarra com palmas e Revés trombone triste (`musica` em `cena.js`).
- **Catedral** em 3D do Tripo, a partir de arte do Eric no Gemini (`m/marco_catedral.*`); se não carregar, fica a feita por código.
- **Correção**: desde a 1.3.0 aparecia "A internet falhou ao carregar a mesa" a cada jogada; era um nome repetido (`antes`) em `app.js`, não a internet.

## Versão 1.5.0 (26/12/2026)
- **Museu, Arcos, Ponte, Caranguejo e Coqueiro** do Tripo, das artes do Eric no Gemini. Cada um tem duas malhas em `public/m`: `marco_<nome>.json` (detalhada, só na Alta) e `marco_<nome>_b.json` (leve, Média e Baixa). Se não carregar, fica a feita por código.
- **Coqueirinhos** no lugar das arvorezinhas dos quarteirões; na Baixa aparecem 20 dos 35.

## Versão 1.6.0 (26/12/2026)
- **Cajueiro do centro** novo, da arte do Eric no Gemini e modelo do Tripo (`marco_cajueiro.json` na Alta, `_b` nas outras). A base de terra fica enterrada para as raízes saírem da grama; os cajus são pendurados por código (`cajus` em `maquetes.js`). A árvore antiga (`arvore_g`, `arvore_m`) saiu do projeto.

## Versão 1.7.0 (26/12/2026)
- **Casinhas** novas, modeladas no Blender por `ferramentas/casas.py` (sobrado e térrea, versão detalhada para a Alta e leve `_b` para a Média; na Baixa os quarteirões seguem sem casas).
- **Cores** em `public/casario.js`: só claras (branco, laranja clarinho, azul bebê, salmão, amarelo gema, vermelho clarinho), nunca iguais entre vizinhas, nem na esquina; o teste confere. Pedido do Eric: nada de azul-marinho, preto ou vermelho-sangue.
- Regra do Eric: Blender primeiro; Tripo só para o que não sai bem nele.

## Versão 1.8.0 (26/12/2026)
Ajustes de jogo, a partir de milhares de partidas simuladas. Nada mudou em modelos e cenário.
- **Ritmo:** `PULO` em `dados.js` deixa o pulo duas vezes mais rápido. `tempoAnda` diz quanto a animação dura; servidor, robô e relógio esperam por ela (antes esperavam bem mais que o necessário, sobretudo no Papagaio). Quem mexer no movimento em `cena.js` ajusta `tempoAnda`.
- **Modo rápido** com 20 rodadas (eram 30).
- **Dinheiro inicial por ordem:** `EXTRA`, $ 150 mil a mais a cada posição. Antes, com 4 jogadores, o 1º vencia 29% e o 4º 20%.
- **Volume geral** (`VOLUME` em `cena.js`) com limitador: os sons estavam baixos demais para celular.
- **Celular pequeno em pé** (até 620 px de altura): a ficha do lugar encolhe e os botões de compra cabem.
- **Dica** de construir na primeira vez que a pessoa cai no próprio terreno (some depois; `dicaObra` no aparelho).

## Versão 1.8.1 (26/12/2026)
- **Som equilibrado:** a fanfarra da Sorte e o trombone do Revés (`nv` em `musica`) saíam no limite e os outros sons baixos; agora ficam próximos.

## Versão 1.9.0 (26/12/2026)
- **Carros, ônibus e pessoas** novos, do Blender (`ferramentas/vida.py`; o que ele divide com `casas.py` está em `base.py`). Pernas e braços balançam no passo.
- **Movimento por qualidade** (pedido do Eric): Alta, tudo se mexe; Média, mar e carros se mexem e as pessoas ficam paradas; Baixa, tudo parado. Carros e gente agora aparecem na Baixa.

## Versão 1.9.1 (26/12/2026)
- **Logo e ícone** com nome novo (`-v2`). A arte nova é da 1.1.1, mas tinha o mesmo nome da antiga, e quem abriu a 1.0.0 ou a 1.1.0 continuava vendo o caju antigo pelo cache de 7 dias.

## Versão 1.10.0 (27/12/2026)
Revisão de menu e botões com o guia da skill de jogos (`menu-e-botoes.md`). Modelos e cenário não mudaram.
- **Placa da rodada** (`#rodada`) e **botão de som** no alto, abaixo dos jogadores. A barrinha anda com a partida; na última rodada a placa fica vermelha.
- **Voltar do Android** abre "Sair da partida?" (`pedeSair` em `app.js`). A entrada do histórico é criada no primeiro toque, porque o navegador ignora a que nasce sem toque.
- **Negociar** apagado explica o motivo ao tocar (`naoTroca`); a sala diz que falta alguém.
- **Resultado** mostra dinheiro, lugares e casas de cada um (`riqueza`).
- Letras de no mínimo 12 px nos níveis dos bonecos.

- 28/12/2026, 1.11.0: quem fale vê na hora "Sair e manter o XP" ou "Assistir até o fim"; "Reduzir movimento" em Mais > Qualidade do jogo; sair no meio de uma animação não mostra mais o aviso falso de internet. Primeira abertura medida: 4,9 MB na Alta, 3,7 na Média e 3,6 na Baixa (limite do guia: 5 MB).
- 01/01/2027, 1.11.1: no código de 6 números, as próprias bolinhas viram o V (antes um desenho separado aparecia por cima). Só `estilo.css` e `app.js`.

## Futuras atualizações possíveis (nada feito; só começar quando o Eric pedir)
Pedidas pelo Eric:
- **Dados** para escolher: cores diferentes, transparente, com efeito.
- **Mesas**: Mata Atlântica, mesa de bar, madeira boa, ilha vulcânica.
- **Mais bonecos** para escolher.
- **Passe** para liberar bonecos (sem lucro com o Zé Peixe).

Pendências conhecidas:
- Recuperar senha por e-mail: falta configurar o SMTP.
- Fotos próprias de Orlinha, Paróquia São José, Aruana, Orla do Pôr do Sol, Catamarã e Feira do Turista.
- Teste em celular mais simples (no do Eric, a Alta da 1.9.0 rodou lisa).

Sugestões do Claude, ainda não aprovadas:
- Dados e mesas liberados por nível.
- Eventos de época: São João e Pré-Caju, com enfeites e cartas próprias.
- Ranking e conquistas.
- Boneco Caju igual ao da logo.
