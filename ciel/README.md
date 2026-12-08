# Ciel

App do Ciel: demos, agenda, road map e to-do de cada faixa. É uma réplica
do app da Bela Ciavatta (mesmas telas, navegação e funções), com
identidade neutra e dados próprios.

- **Link do app:** https://bananagoldrec-wq.github.io/Boogie-app/ciel/
- **Senha:** `ciel`

## Como entrar (você e quem for editar junto)

1. Abra o link no celular ou no computador.
2. Digite a senha `ciel` e toque em **Entrar**. O aparelho fica liberado;
   **sair**, no fim da tela inicial, trava de novo.
3. No celular, dá pra instalar como app: no iPhone, Safari → Compartilhar →
   **Adicionar à Tela de Início**; no Android, menu do Chrome → **Instalar app**.

Não precisa de conta nem de e-mail. Cada aparelho entra com um acesso
anônimo próprio e todos leem e editam os mesmos dados.

## O que tem

- **Demos**: as faixas na ordem, com ▶ pra ouvir no player de baixo. Nome
  editável; no ⋯ de cada faixa: mudar a ordem, subir o áudio, colar link do
  Google Drive ou Dropbox e abrir o to-do.
- **Calendário**: a agenda mês a mês. Toque num dia pra marcar um
  compromisso (estúdio, ensaio, mix, master, reunião, entrega, lançamento,
  outro), com horário, faixa e observações. Embaixo, os próximos e os
  atrasados. Começa vazio.
- **Road map**: os marcos (com início, prazo, notas e checklist; os itens
  dá pra arrastar de um marco pro outro) e quantas faixas estão em cada
  etapa (Demo → Arranjo → Gravação → Mix → Master → Pronta).
- **To-do**: uma lista por faixa, com a etapa, tarefas, notas e um
  checklist padrão. Tarefa com dia aparece na agenda.

## Onde ficam os dados

Tudo sincroniza pelo Firestore (mesmo projeto Firebase do app da Bela
Ciavatta), na coleção `pato_settings`, em docs com o prefixo `ciel__`
(`ciel__events__…`, `ciel__tracks__…`, `ciel__milestones__…`). Não
encosta nos dados da Bela (`bc__`). O que uma pessoa muda aparece pras
outras em poucos segundos. Sem internet, o app segue salvando no aparelho
e envia quando a conexão volta (a bolinha no topo fica verde quando está
sincronizado).

Áudio subido pelo app fica só no aparelho de quem subiu (o Storage do
Firebase não está ativado). Pra todo mundo ouvir, use 🔗 com um link do
Google Drive em "Qualquer pessoa com o link".

## Publicação

O Ciel fica na pasta `ciel/` do repositório Boogie-app e é publicado no
GitHub Pages junto com os outros apps, no mesmo fluxo da Bela Ciavatta:

- o que chega no branch principal (`claude/disco-boogie-globe-app-fp48c2`)
  é publicado pelo workflow **Deploy to GitHub Pages**;
- um branch `claude/...` (as conversas com o Claude) que mexe **só** em
  `ciel/` é levado sozinho pro branch principal e publicado pelo workflow
  **Ciel — publicar mudanças**. A mudança aparece no mesmo link em 1–2
  minutos.

## Arquivos

- `index.html`, `css/ciel.css`, `js/ciel.js`: o app.
- `manifest.json`, `sw.js`, `icons/`: instalação como app.
- `../tools/make_ciel_icons.py`: gera os ícones
  (`python3 tools/make_ciel_icons.py` na raiz do repositório, precisa do
  Pillow; fonte Reenie Beanie, licença SIL OFL).

Ao mexer em `js/ciel.js` ou `css/ciel.css`, suba o `?v=` deles no
`index.html` e, junto, o `data-build` do `<html>` e o `BUILD` no topo do
JS (os três iguais).
