# Ciel — instruções pro Claude

App web estático (HTML/CSS/JS puro, sem build) nesta pasta `ciel/` do
Boogie-app, publicado no GitHub Pages em
https://bananagoldrec-wq.github.io/Boogie-app/ciel/. O dono pede mudanças
por texto e espera vê-las no mesmo link.

## Publicar

- Mexa só em arquivos dentro de `ciel/` e faça push no branch da sessão
  (`claude/...`). O workflow `.github/workflows/ciel-publicar.yml` junta o
  branch no branch principal (`claude/disco-boogie-globe-app-fp48c2`) e
  dispara `pages.yml`, que publica. Se o branch mexer em qualquer arquivo
  fora de `ciel/`, ele não publica sozinho.
- Depois do push, confira que os workflows "Ciel — publicar mudanças" e
  "Deploy to GitHub Pages" terminaram com sucesso:
  `gh api "repos/bananagoldrec-wq/Boogie-app/actions/runs?per_page=5"`.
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
- Pra conferir a sincronização entre aparelhos depois de uma mudança:
  `node ciel/tools/teste-sincronizacao.js` (cria, edita e apaga um
  compromisso "TESTE sync" em dois acessos anônimos diferentes).
- Chaves locais (`localStorage`, IndexedDB, cache do service worker) usam o
  prefixo `ciel`: o site divide a origem `bananagoldrec-wq.github.io` com
  os outros apps do Boogie-app.

## Estilo

- Mesmas fontes, tamanhos e espaçamentos do app da Bela Ciavatta; paleta
  neutra (variáveis no topo de `css/ciel.css`).
- Textos em português, simples e diretos.
