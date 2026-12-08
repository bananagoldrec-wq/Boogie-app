# Ciel — instruções pro Claude

App web estático (HTML/CSS/JS puro, sem build) publicado no GitHub Pages
em https://bananagoldrec-wq.github.io/ciel/. O dono pede mudanças por
texto e espera vê-las no mesmo link.

## Publicar

- Trabalhe no branch que a sessão indicar (`claude/...`) e faça push nele.
  O workflow `.github/workflows/publicar.yml` junta o branch no `main` e
  dispara `.github/workflows/pages.yml`, que publica. Não é preciso abrir PR.
- Depois do push, confira que os dois workflows terminaram com sucesso:
  `gh api "repos/bananagoldrec-wq/ciel/actions/runs?per_page=5"`.
  Se o merge der conflito, traga o `main` pro seu branch, resolva e envie
  de novo.
- Ao mexer em `js/ciel.js` ou `css/ciel.css`, suba o `?v=` deles no
  `index.html` e, junto, o `data-build` do `<html>` e o `BUILD` no topo de
  `js/ciel.js` (os três com o mesmo número). Sem isso, aparelhos com a
  versão antiga em cache podem misturar versões.

## Dados

- Firestore do projeto `frisson-agenda`, coleção `pato_settings`, docs
  `ciel__<tracks|events|milestones>__<id>`. Login anônimo; a trava de
  senha (`APP_PASSWORD = "ciel"`) é só pra visitante casual.
- A coleção é compartilhada com outros apps do dono (a Bela Ciavatta usa
  `bc__`, o Pato usa `templates`). Nunca leia, grave ou apague docs fora do
  prefixo `ciel__`.
- A agenda do Ciel é montada pelo dono: não coloque compromissos, faixas ou
  marcos de exemplo. Se testar com dados de verdade, apague-os no fim.
- Chaves locais (`localStorage`, IndexedDB, cache do service worker) usam o
  prefixo `ciel`: o site divide a origem `bananagoldrec-wq.github.io` com
  o app da Bela Ciavatta.

## Estilo

- Mesmas fontes, tamanhos e espaçamentos do app da Bela Ciavatta; paleta
  neutra (variáveis no topo de `css/ciel.css`).
- Textos em português, simples e diretos.
