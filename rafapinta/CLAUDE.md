# Rafa Pinta — instruções pro Claude

App web estático (HTML/CSS/JS puro, sem build) nesta pasta `rafapinta/` do
Boogie-app, publicado no GitHub Pages em
https://bananagoldrec-wq.github.io/Boogie-app/rafapinta/. O dono pede
mudanças por texto e espera vê-las no mesmo link. É uma réplica do app do
Ciel (`ciel/`), que por sua vez replica o da Bela Ciavatta.

## Publicar

- Mexa só em arquivos dentro de `rafapinta/` e faça push no branch da
  sessão (`claude/...`). O workflow `.github/workflows/rafapinta-publicar.yml`
  junta o branch no branch principal (`claude/disco-boogie-globe-app-fp48c2`)
  e dispara `pages.yml`, que publica. Se o branch mexer em qualquer arquivo
  fora de `rafapinta/`, ele não publica sozinho.
- Depois do push, confira que os workflows "Rafa Pinta — publicar mudanças"
  e "Deploy to GitHub Pages" terminaram com sucesso:
  `gh api "repos/bananagoldrec-wq/Boogie-app/actions/runs?per_page=5"`.
- Ao mexer em `js/rafapinta.js` ou `css/rafapinta.css`, suba o `?v=` deles
  no `index.html` e, junto, o `data-build` do `<html>` e o `BUILD` no topo
  de `js/rafapinta.js` (os três com o mesmo número). Sem isso, aparelhos
  com a versão antiga em cache podem misturar versões.

## Dados

- Firestore do projeto `frisson-agenda`, coleção `pato_settings`, docs
  `rafapinta__<tracks|events|milestones|setlist>__<id>` (set list: um doc
  por música, `{ titulo, ordem, nota }`). Login anônimo; a trava de
  senha (`APP_PASSWORD = "rafapinta"`) é só pra visitante casual.
- A coleção é compartilhada com outros apps do dono (a Bela Ciavatta usa
  `bc__`, o Ciel usa `ciel__`, o Pato usa `templates`). Nunca leia, grave
  ou apague docs fora do prefixo `rafapinta__`.
- A agenda é montada pelo dono: não coloque compromissos, faixas ou marcos
  de exemplo. Se testar com dados de verdade, apague-os no fim.
- Pra conferir a sincronização entre aparelhos depois de uma mudança:
  `node rafapinta/tools/teste-sincronizacao.js` (cria, edita e apaga um
  compromisso "TESTE sync" em dois acessos anônimos diferentes).
- Chaves locais (`localStorage`, IndexedDB, cache do service worker) usam o
  prefixo `rafapinta`: o site divide a origem `bananagoldrec-wq.github.io`
  com os outros apps do Boogie-app.

## Estilo

- Mesmo layout, tamanhos e espaçamentos do Ciel e da Bela Ciavatta. A
  identidade vem da capa do disco "Rafa Pinta e a Nuvem": ferrugem
  (`#973a1d`), preto e o creme das letras (`#eadcc8`), com grão de
  papel/xerox no topo e na tela de entrada. A letra à mão é a Amatic SC
  (parecida com o título pintado da capa). Variáveis no topo de
  `css/rafapinta.css` e o bloco "a capa" no fim dele.
- Ícones: `python3 rafapinta/tools/make_icons.py` (precisa do Pillow;
  fonte em `rafapinta/tools/fonts`). O `tools/make_rafapinta_icons.py` da
  raiz é o gerador antigo (marrom/terracota): não use.
- Não presuma o gênero de quem é Rafa Pinta: nos textos, "de Rafa Pinta",
  sem artigo.
- Textos em português, simples e diretos.
