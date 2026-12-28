# Cajueiro Imobiliário: leia antes de alterar

Duas conversas do Claude trabalham neste repositório ao mesmo tempo. Este arquivo diz quem cuida de quê e como não desfazer o trabalho da outra. O jogo em si (regras, decisões, histórico) está em `docs/projetos/cajueiro-imobiliario.md`.

## Toda alteração segue estes passos
1. Baixe a `main` do GitHub e leia este arquivo, inclusive os **Recados** no fim.
2. Confira na tabela se o arquivo é seu. Se não for, avise o Eric antes de mexer.
3. Altere e teste (`npm test`, com Postgres **local**) e jogue um pouco no navegador.
4. Baixe a `main` de novo e junte as mudanças. **Nunca force o envio.** Em conflito, mantenha os dois lados e teste outra vez.
5. Use uma versão **maior que a da `main` naquele momento**, igual em `package.json`, `package-lock.json`, `public/app.js`, `public/sw.js`, `public/404.html` e `public/offline.html`. Mudança só de documentação não troca a versão.
6. Registre a versão no documento do projeto e deixe um recado aqui se a outra conversa precisar saber.
7. Envie e confira a versão no ar. Todo envio à `main` reinicia o jogo na Shard Cloud.

## Quem cuida de quê
| Conversa | Arquivos |
|---|---|
| **Gráficos** | modelos 3D, `public/maquetes.js`, `public/casario.js`, `public/vida.js`, `public/agua.js`, `ferramentas/`, `public/m/` |
| **Código** | `public/regras.js`, `server.mjs`, `lib/`, `db/`, `test/`; som, desempenho e testes |
| **As duas, com cuidado** | `public/cena.js` (o código mexe só no som e no tempo do pulo; o resto é dos gráficos), `public/dados.js`, `public/app.js`, `public/estilo.css`, `public/index.html`, `public/sw.js`, documentação |

Arquivo fora da tabela: veja no histórico do Git quem mexeu por último e avise o Eric se for da outra conversa.

## Ligações que quebram fácil
- **Movimento dos bonecos:** mudou a duração em `cena.js` (`passo`, `voa`, `arruma`)? Ajuste `tempoAnda` em `dados.js`. Servidor, robôs e relógio esperam por esse tempo. `PULO` acelera ou freia todos os pulos.
- **Outras animações** (dados, cartas, avisos): a espera de cada uma está em `DURA`, em `regras.js`.
- **Som:** todo som novo chama `liga()` e sai por `geral`, nunca direto em `ac.destination`. Assim respeita o volume e o limitador.
- **Arquivo `.js` novo em `public/`:** inclua na lista `APP` de `sw.js`, senão o jogo instalado não abre sem internet.
- **Imagem ou modelo trocado** em `icons`, `m`, `lugares` ou `fonts`: dê um nome novo ao arquivo. Com o mesmo nome, o celular mostra o antigo por até 7 dias.
- **Regras:** `regras.js` roda no servidor e no celular. Não use nada de tela nem de rede nele.
- **Números de equilíbrio** (`RODADAS`, `INICIAL`, `EXTRA`): mude só depois de olhar as vitórias por ordem que `npm test` mostra.

## Decisões do Eric que valem para as duas
- Qualidade Alta: modelos 3D perfeitos. Perda de detalhe só na Média e na Baixa.
- Movimento por qualidade: Alta, tudo se mexe; Média, mar e carros; Baixa, tudo parado.
- Modelo 3D: Blender primeiro; Tripo só para o que não sair bem nele.
- Futuras atualizações: só começar quando ele pedir.

## Recados
Formato: data, de quem para quem, o que saber. Quem resolver apaga o recado.

- 26/12/2026, código para gráficos: desde a 1.8.0 o pulo é duas vezes mais rápido e o som passa por um volume geral. Veja as duas primeiras ligações e a de som, acima.
- 27/12/2026, código para gráficos: na 1.10.0 a placa da rodada e o som ocupam uma faixa logo abaixo dos jogadores. Ao mexer na câmera, não conte com esse espaço livre.
- 28/12/2026, código para gráficos: na 1.11.0 `calmo` em `cena.js` virou variável (troca com `setCalmo`, em Mais > Qualidade do jogo). Use sempre a variável, não `matchMedia`; no CSS, `html.calmo`. A primeira abertura na Alta já está em 4,9 MB e o limite é 5: modelo novo precisa sair de outro ou carregar depois.
