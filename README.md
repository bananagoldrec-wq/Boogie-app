# 🎧 beno · negociação de shows

App pra **negociar shows no Rio de Janeiro**: cadastro de curadores e casas,
funil de negociação, agenda e mensagens prontas no WhatsApp. Mesmo jeitão da
agenda do Frisson — abre em `beno.html`.

## Como funciona

**Tela inicial:** só o logo e quatro botões — Séries, Calendário, Demos e
Drive (e um "sair" discreto). Dentro de cada parte o topo tem só o logo
(toque = volta pro início) e as abas pra trocar de parte.

**Partes:**

- **Negociações** — funil em colunas (A contatar → Contatado → Conversando →
  Proposta enviada → Fechado → Já tocou → Recusado). Arraste o card entre
  colunas (ou use *Avançar →*). No celular vira uma lista por etapa.
- **Agenda** — calendário mensal com as datas pretendidas, feriados nacionais e
  do Rio destacados. Clique num dia vazio pra abrir uma negociação já com a
  data; arraste um dia pro outro pra remarcar.
- **Contatos** — cadastro de curadores/casas com WhatsApp, Instagram, bairro,
  linha musical, cachê de referência e melhor dia.

**O que ele automatiza:**

1. **Follow-up sozinho.** Cada etapa tem um prazo de cobrança (contatado = 3
   dias, proposta = 2 dias, e assim por diante). Sempre que você mexe na
   negociação — muda de etapa, manda mensagem ou registra um contato — o app
   já agenda a próxima cobrança. A faixa amarela no topo mostra quem está
   esperando resposta, e o botão filtra só esses.
2. **Mensagem certa pra cada momento.** O app sugere o texto conforme a etapa
   (1º contato, apresentação, proposta, follow-up, confirmação, agradecimento,
   reativação) e abre pronto no WhatsApp. Ao abrir, a etapa avança e o
   follow-up é reagendado sozinho.
3. **Cadastro em massa.** O ícone ⤓ importa de três jeitos, sempre com
   pré-visualização e caixinha pra escolher o que entra:
   - **Contatos** — cola a lista de curadores, um por linha, em quase qualquer
     formato; ele separa nome, casa, bairro e telefone.
   - **Shows (agenda)** — cola uma linha por show começando pela data
     (`15/09 – Baz`); sem o ano, assume o próximo.
   - **Google Agenda** — conecta na conta (veja abaixo) e busca os shows
     direto, ou lê um `.ics` exportado. Ignora cancelado e o que acabou há
     mais de 60 dias. Guarda o id do evento, então buscar de novo **atualiza**
     os shows — inclusive movendo a data de quem você remarcou no Google — em
     vez de duplicar.

## Conectar no Google Agenda

O app pede **só leitura** (`calendar.readonly`): ele lista suas agendas e lê os
compromissos, e não tem como escrever nem apagar nada. O token vale ~1h e fica
só na memória — nunca é gravado no aparelho.

Precisa de um **Client ID**, criado uma vez (de graça) na conta que tem a
agenda:

1. Abra [console.cloud.google.com](https://console.cloud.google.com) logado na
   conta certa e crie um projeto (ex.: `Beno Agenda`).
2. **APIs e serviços → Biblioteca** → procure **Google Calendar API** →
   **Ativar**.
3. **APIs e serviços → Tela de permissão OAuth**:
   - Conta do Google Workspace (domínio próprio): escolha **Interno** — sem
     verificação e sem tela de "app não verificado".
   - Gmail comum: escolha **Externo** e adicione seu e-mail em **Usuários de
     teste**. Aí aparece um aviso de app não verificado, que é só avançar.
4. **APIs e serviços → Credenciais → Criar credenciais → ID do cliente OAuth**:
   - Tipo: **Aplicativo da Web**
   - **Origens JavaScript autorizadas**: `https://bananagoldrec-wq.github.io`
   - URI de redirecionamento não é necessário.
5. Copie o **ID do cliente** e cole no app, em ⤓ → **Google Agenda**.

O Client ID é público por natureza (fica visível no código de qualquer site que
o use), então não tem problema ele ficar salvo no app.

> O botão de conectar só funciona no endereço do GitHub Pages, que é a origem
> autorizada — não funciona em `localhost` nem no preview do Claude, a menos que
> você adicione essas origens também.
4. **Cadastro que cresce sozinho.** O que você digita numa negociação atualiza
   a ficha do contato, e digitar um nome já cadastrado preenche o resto.

**Mensagens padrão** ficam no ícone 💬, com as variáveis `{curador}` `{casa}`
`{bairro}` `{data}` `{diaSemana}` `{estilo}` `{cache}` `{dj}` `{linkSet}`
`{linkInsta}`. É lá também que você põe seu nome artístico, estilo padrão e os
links do set e do Instagram. O ícone 📄 exporta tudo em CSV.

## Onde os dados ficam

Grava sempre no **próprio aparelho** (`localStorage`), então funciona offline e
sem configuração nenhuma. Em paralelo tenta sincronizar no **Firestore**, nas
coleções `beno_negociacoes`, `beno_contatos`, `beno_logistica` e `beno_config` —
separadas das da agenda do Frisson. Se o Firebase não responder ou as regras não
liberarem essas coleções, o app segue rodando normalmente só no aparelho.

### Ligar a sincronização entre aparelhos

Os dois apps dividem o mesmo projeto Firebase (`frisson-agenda`), então as
regras precisam cobrir os dois — publicar só as do Beno tira a agenda do
Frisson do ar. No [console do Firebase](https://console.firebase.google.com),
projeto **frisson-agenda**:

1. **Criação → Authentication → Sign-in method**: o método **Anônimo** precisa
   estar ativado. O app entra com `signInAnonymously`, e sem isso o
   `request.auth` das regras nunca é preenchido.
2. **Criação → Firestore Database → Regras**, e publique o conjunto inteiro:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    // agenda do Frisson
    match /bookings/{doc} { allow read, write: if request.auth != null; }
    match /artists/{doc}  { allow read, write: if request.auth != null; }
    match /settings/{doc} { allow read, write: if request.auth != null; }

    // app do Beno
    match /beno_negociacoes/{doc} { allow read, write: if request.auth != null; }
    match /beno_contatos/{doc}    { allow read, write: if request.auth != null; }
    match /beno_logistica/{doc}   { allow read, write: if request.auth != null; }
    match /beno_config/{doc}      { allow read, write: if request.auth != null; }

    // agenda do Pato com Laranja
    match /pato_bookings/{doc} { allow read, write: if request.auth != null; }
    match /pato_artists/{doc}  { allow read, write: if request.auth != null; }
    match /pato_settings/{doc} { allow read, write: if request.auth != null; }

    // Banana Gold Records · lançamentos
    match /bg_releases/{doc} { allow read, write: if request.auth != null; }
    match /bg_events/{doc}   { allow read, write: if request.auth != null; }
    match /bg_tracks/{doc}   { allow read, write: if request.auth != null; }
  }
}
```

Ao conectar, cada aparelho envia o que só existe nele e fica com a união dos
dois — então a ordem em que você abre não importa e nada se perde no primeiro
encontro. Depois disso o par vira espelho, e aí **apagar num aparelho apaga em
todos**, que é o comportamento esperado de sincronização.

Config (nome artístico, links, mensagens padrão) não é unida: vale sempre a
última gravação, porque é um documento só.

> 🔁 **Ao mexer em `js/beno.js` ou `css/beno.css`, suba o `?v=` do
> `beno.html`.** O GitHub Pages manda `max-age=600` nos arquivos e o
> `index.html` registra um service worker no site inteiro, então sem trocar a
> URL o navegador continua rodando a versão antiga — foi assim que uma troca
> de senha não pegou nos aparelhos que já tinham aberto o app.

> ⚠️ A senha de acesso (`APP_PASSWORD` no topo de `js/beno.js`) trava a tela
> contra visitante casual, mas **não é segurança de verdade**: quem abrir o
> código do app encontra a senha, e o banco fica acessível a qualquer sessão
> anônima por trás dela. Como aqui trafegam contatos e cachês, vale trocar a
> senha e, se quiser isolamento real, criar um projeto Firebase só pra esse app.

---

# 🪩 Disco & Boogie Globe

Descoberta de música **disco e boogie dos anos 70 e 80** através de um mapa-múndi
interativo. Clique num país e mergulhe no groove. **Sem chave de API, sem
cadastro, sem backend** — apenas arquivos estáticos prontos para o GitHub Pages.

## ✨ Recursos

- 🗺️ Mapa 2D interativo com **Leaflet.js** e marcadores em **26 países** de
  todos os continentes (24 com faixas curadas + países marcados como sem
  produção do gênero)
- 🎨 Visual retrô anos 70/80 (laranja, dourado, marrom, bege, fontes *Lobster* +
  *Playfair Display*, estética de capa de vinil) com animações suaves
- 📱 Layout responsivo para mobile
- 🎵 Players embutidos públicos do **YouTube** e do **Spotify** (prévia sem login)
- ▶️ **Prévia de 30s** inline em cada faixa (só uma toca por vez) + botão
  *Ouvir completo*
- 🎚️ **Playlists** com nome, salvas no `localStorage`: criar, renomear, deletar,
  reordenar/remover faixas e **reproduzir em sequência** — tudo offline
- 🔎 Enriquecimento ao vivo via **MusicBrainz** (rate limit de 1 req/seg) e
  **Discogs**, sempre com *fallback* para a base curada local

## 🧱 Estrutura

```
/index.html
/css/style.css
/js/app.js          → orquestra tudo
/js/map.js          → mapa Leaflet + países
/js/musicbrainz.js  → API MusicBrainz (sem chave, rate-limited)
/js/discogs.js      → API Discogs (sem chave, best-effort)
/js/player.js       → modal com YouTube + Spotify
/js/algorithm.js    → mescla, deduplica e ordena
/data/seeds.json    → base curada (8 faixas por país)
```

## 🌍 Países

Brasil · Estados Unidos · França · Reino Unido · Alemanha · Nigéria · Jamaica ·
Itália · Argentina.

## 🚀 Publicar no GitHub Pages

1. Faça push deste repositório para o GitHub.
2. Em **Settings → Pages**, selecione a branch (ex.: `main` ou a branch do app)
   e a pasta `/ (root)`.
3. Acesse `https://SEU-USUARIO.github.io/SEU-REPO/`.

Para rodar localmente (necessário um servidor por causa do `fetch` do JSON):

```bash
python3 -m http.server 8000
# abra http://localhost:8000
```

## 🔌 Como os dados funcionam

1. Ao clicar num país, as faixas **curadas** aparecem instantaneamente.
2. Em paralelo, o app consulta **MusicBrainz** e **Discogs**.
3. Os resultados são mesclados, deduplicados e ordenados por ano (até 12 faixas).
4. Qualquer falha de rede/CORS é tratada com `try/catch` — o app sempre cai de
   volta para a base local.

### Sobre os IDs de mídia

A base `data/seeds.json` traz artista, título e ano **curados** de faixas reais,
com IDs de YouTube preenchidos para as faixas mais icônicas. O player **sempre**
oferece botões de busca no YouTube e no Spotify como *fallback*, então a
reprodução funciona mesmo quando um ID específico não está presente ou ficou
desatualizado. Sinta-se à vontade para completar mais `youtube_id` /
`spotify_embed` no JSON.

---

# 🦆🍊 pato com laranja · agenda de música

Agenda de DJs/música ao vivo das unidades do **Pato com Laranja** — mesma base
da agenda do Frisson, com a identidade dos posts do Pato. Abre em `pato.html`.

- **Um seletor de unidade** no topo (São Conrado, Leblon Praia, Leblon Dias
  Ferreira, Barra Praia, Barra Pepê, São Paulo). Calendário, escala do dia,
  mensagens, arte e CSV seguem a unidade escolhida. Lista em `UNITS`, no topo de
  `js/pato.js`.
- **Calendário comum** (grade dom–sáb, igual em todas as unidades e no
  celular). Tocar no nome do mês abre os 12 meses do ano, com quantas escalas
  cada mês tem.
- Cada escala é `data + unidade` (doc `AAAA-MM-DD_unidade` em `pato_bookings`),
  com horário, programação (DJ / ao vivo), status e contato.
- **Carta do DJ** (`pato-carta-dj.pdf`, botão 📄): tipo de som, equipamento,
  informações práticas. Fonte em `tools/pato-carta-dj.html`; pra regerar,
  `node tools/make_pato_carta.mjs` e suba o `?v=` do `CARTA_URL`.
- Mensagens prontas no WhatsApp com `{unidade}`, `{endereco}`, `{horario}`,
  `{mapa}` e `{cartaLink}`.
- Compartilhar gera a arte do mês no padrão dos stories do Pato.
- Feriados: nacionais + municipais do Rio (unidades RJ) ou de São Paulo.

Grava na nuvem (coleções `pato_*`, mesmo projeto Firebase — publique as regras
acima). Se a nuvem não responder ou as regras ainda não liberarem as coleções,
segue salvando no aparelho e sobe o que ficou pendente quando conectar.
Ao mexer em `js/pato.js`/`css/pato.css`, suba o `?v=` do `pato.html`.

---

# 🍌 banana gold records · séries e lançamentos

App da equipe do selo pra organizar as **séries institucionais** (EPs e LPs que
o próprio selo produz) e o **calendário de lançamentos**. Abre em
`bananagold.html`. Mesma base das agendas do Frisson e do Pato, com a
identidade do selo (verde-banana + preto).

**Três abas:**

- **Séries** — Groovy Tools, Carna Tools, Jacuzzi Edits, Gangue do Sorriso,
  Baile Tools, Selector Tools e Tributes, cada uma com seus volumes. Cada volume tem
  status (planejado → em produção → agendado → lançado), data, responsável,
  links do Bandcamp/SoundCloud, faixas e um checklist (master, arte,
  metadados/ISRC, upload, distribuidora, press release, posts). `+ Vol.` cria o
  próximo volume da série.
- **Calendário** — mês a mês com os lançamentos (cor da série) e as tarefas da
  equipe. Sextas e feriados destacados. Toque num dia pra marcar uma tarefa
  (com responsável e lançamento ligado) ou criar um lançamento naquele dia.
  Lançamentos com só o mês confirmado aparecem numa faixa acima da grade.
- **Demos** — só o nome da música e pra onde ela vai. Cada uma tem "Mandar
  pra…" com os projetos que ainda não saíram, agrupados por série, e
  "+ Criar projeto novo…" pra dar nome livre a um projeto (EP ou LP), que
  entra em "Projetos novos" na aba Séries. Embaixo ficam as músicas já
  alocadas, por projeto, pra realocar ou devolver pra fila.

**Áudio das demos (WAV):** no campo de nova demo tem "♪ WAV" (dá pra escolher
vários; cada arquivo vira uma demo com o nome dele) e cada música tem
"+ WAV"/"trocar", ▶ pra ouvir e ⤓ pra baixar. No computador dá pra arrastar
os WAVs pra aba. O ▶ aparece também no set list do projeto. Tocar abre o **player**
embaixo da tela: toca o WAV original, sem compressão (mostra bits/kHz quando
lê o cabeçalho), com barra de posição, anterior/próxima dentro da lista onde
o play foi apertado, passa sozinho pra próxima e responde aos controles da
tela de bloqueio. Os arquivos vão
pro **Firebase Storage** em `bg_demos/` (até 300 MB cada). Enquanto o Storage
não estiver ligado, o áudio fica guardado só no aparelho de quem subiu
(aparece "só aqui"); depois de ligar, é só tocar em "trocar" e escolher o
arquivo de novo pra subir pra nuvem.

Sem Storage (ou enquanto ele não funciona), cada música tem 🔗 pra colar um
link do **Google Drive** ou do **Dropbox**: o app converte pro endereço de
download e toca no mesmo player; ↗ abre o original. No Drive o arquivo tem
que estar em "Qualquer pessoa com o link", e acima de ~100 MB o Drive mostra
um aviso antes do download e não toca dentro do app (Dropbox não tem esse
limite).

**Aba Drive:** botão pra abrir a pasta **MUSICAS BANANA** no Google Drive e a
lista dos áudios que estão nela (lida pela Drive API com a chave do app — a
pasta precisa estar em "Qualquer pessoa com o link" e a chave com a Google
Drive API liberada). Cada arquivo tem "Ligar a uma música…" (demo da fila ou
música de projeto) ou "+ Criar demo nova com esse arquivo"; ligar um arquivo
a outra música tira ele da anterior.

Pra ligar, no console do Firebase, projeto **frisson-agenda**:

1. **Criação → Storage → Primeiros passos.** Projetos novos pedem o plano
   **Blaze** (pago por uso) pra ter Storage; até 5 GB guardados o uso é
   gratuito, e dá pra pôr um alerta de orçamento em Uso e faturamento.
2. **Storage → Regras**, publique:

```
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /bg_demos/{faixa}/{arquivo} {
      allow read, delete: if request.auth != null;
      allow write: if request.auth != null
                   && request.resource.size < 300 * 1024 * 1024
                   && request.resource.contentType.matches('audio/.*');
    }
  }
}
```

Dentro de cada projeto o painel abre no **set list**: as faixas na ordem, com
nome editável, ↑/↓ pra reordenar, ⤺ pra devolver pra demos, campo pra
escrever uma faixa nova e "Puxar uma demo da fila". O resto (datas, links,
checklist) fica em "Detalhes do lançamento". As faixas ficam na coleção
`bg_tracks`.

**Gerar cronograma**: no lançamento com data exata, cria 7 tarefas contando
pra trás (master −28 dias, arte −21, metadados −18, upload −14, press −10,
teaser −7, posts no dia). Gerar de novo depois de mudar a data atualiza as
tarefas em vez de duplicar.

O ícone 📅 exporta tudo em `.ics` (importa no Google Agenda) e o ⤓ exporta o
catálogo em CSV.

**Catálogo inicial** (`SEED_LIST` em `js/bananagold.js`), levantado no
Bandcamp do selo em out/2026. Data com dia = confirmada na página do
lançamento; "dia a confirmar" = a discografia do Bandcamp só mostrava mês/ano.
Volumes sem data são os previstos na série que ainda não estavam no Bandcamp.
Além das séries, o `CATALOGO` traz os outros lançamentos do selo (singles,
EPs de artistas, remixes) — aparecem numa lista no fim da aba Séries e no
calendário, sem volume.

As datas de 2026 vêm da planilha da equipe
([Calendário de Lançamentos - BANANA GOLD 2026](https://docs.google.com/spreadsheets/d/1qE7TOlo3JiCqXyudmGMj1B8K-ZEnsTCD70dvbSWvLYY/edit)),
copiada em `PLANILHA` no `js/bananagold.js` com plataforma, sub label,
responsável pela capa e contrato. Onde a página do Bandcamp mostra outro dia,
vale o do Bandcamp e a ficha do lançamento avisa a diferença. O ícone de
planilha no topo do app abre a planilha.

Grava na nuvem nas coleções `bg_releases`, `bg_events` e `bg_tracks` (mesmo projeto
Firebase — publique as regras acima). Sem nuvem, segue salvando no aparelho e
sobe o pendente quando conectar. Senha da equipe: `APP_PASSWORD` no topo de
`js/bananagold.js` (mesmo aviso: trava visitante casual, não é segurança de
verdade). Ao mexer em `js/bananagold.js`/`css/bananagold.css`, suba o `?v=` do
`bananagold.html` e, junto, o `data-build` do `<html>` e o `BUILD` no topo
do JS (os três iguais). Se o celular abrir a página velha com o código novo,
o app percebe a diferença e recarrega sozinho em vez de travar.

---

# 🎙️ Bela Ciavatta · finalização do álbum

App pra fechar o álbum, na mesma base do app da Banana Gold. Abre em
`belaciavatta.html` (senha: `belaciavatta`, em `APP_PASSWORD` no topo de
`js/belaciavatta.js` — trava visitante casual, não é segurança de verdade).
A tela inicial tem o nome, a barra de progresso do álbum e **quatro abas**:

- **Demos** — as faixas na ordem do álbum, com ▶ pra ouvir no player de baixo
  (anterior/próxima, passa sozinho pra próxima, controles da tela de
  bloqueio). Nome editável, ↑/↓ pra mudar a ordem, **+ áudio** sobe o arquivo
  (WAV, MP3, AIFF, FLAC, M4A; dá pra escolher vários de uma vez — cada um vira
  uma faixa — ou arrastar pra aba no computador) e 🔗 cola um link do Google
  Drive ou Dropbox no lugar do upload.
- **Calendário** — mês a mês com os compromissos (estúdio, ensaio, mix,
  master, reunião, entrega, lançamento), cada um com horário e faixa ligada,
  e os prazos dos marcos do road map (◆). Embaixo, a lista dos próximos e dos
  atrasados.
- **Road map** — quantas faixas estão em cada etapa (Demo → Arranjo →
  Gravação → Mix → Master → Pronta), a barrinha de cada faixa e a linha dos
  marcos do álbum (repertório, pré-produção, gravações, mix, master, arte,
  distribuidora, divulgação, lançamento), cada um com prazo, status e notas.
  Dá pra reordenar, apagar e criar marcos.
- **To-do** — uma barra por faixa que abre e fecha, com a etapa, as tarefas
  (marcar, editar, apagar, adicionar), notas da faixa e "+ usar checklist
  padrão" (letra, arranjo, vozes, instrumentos, edição, mix, master, créditos,
  ISRC). "Pendentes" esconde o que já foi feito.

Sincroniza pelo mesmo projeto Firebase dos outros apps **sem precisar mexer
nas regras**: os registros moram na coleção `pato_settings` (já liberada; o
app do Pato só usa o doc `templates` dela) com ids `bc__tracks__…`,
`bc__events__…` e `bc__milestones__…`. O que uma pessoa faz aparece pras
outras em ~2 s. Sem nuvem, segue salvando no aparelho e sobe o pendente quando
conectar (a bolinha no topo fica verde quando está sincronizado).

As 6 demos da pasta BOUNCES do Drive vêm em versão leve (AAC 192k) em
`audio/belaciavatta/`, servidas junto com o app; o ↗ abre o WAV original.
Áudio subido pelo app tentaria o Firebase Storage em `bg_demos/bc-<faixa>/`,
mas o Storage não está ativado no projeto, então fica só no aparelho de quem
subiu ("só neste aparelho") — use 🔗 com um link do Drive pra todo mundo
ouvir. Ícones: `python3 tools/make_belaciavatta_icons.py`. Ao mexer em
`js/belaciavatta.js`/`css/belaciavatta.css`, suba o `?v=` do
`belaciavatta.html` e, junto, o `data-build` do `<html>` e o `BUILD` no topo do
JS (os três iguais).

# ☁️ Ciel

Réplica do app da Bela Ciavatta pro Ciel (mesmas telas, abas, layout e
funções), com paleta neutra e dados próprios. Fica em `ciel/` e abre em
https://bananagoldrec-wq.github.io/Boogie-app/ciel/ (senha: `ciel`). Começa
vazio: sem faixas, marcos ou compromissos de exemplo.

Sincroniza pelo mesmo Firebase, na coleção `pato_settings`, em docs com o
prefixo `ciel__` (o app só lê esses). Um branch `claude/...` que mexe só
em `ciel/` é levado pro branch principal e publicado sozinho pelo workflow
`ciel-publicar.yml`. Detalhes em `ciel/README.md` e `ciel/CLAUDE.md`;
ícones: `python3 tools/make_ciel_icons.py`.

# 🎨 Rafa Pinta

Réplica do app do Ciel pra Rafa Pinta (mesmas telas, abas, layout e
funções), com o visual da capa do disco *Rafa Pinta e a Nuvem* (ferrugem,
preto e letras creme pintadas à mão, na fonte Amatic SC) e dados próprios. Fica em `rafapinta/` e abre em
https://bananagoldrec-wq.github.io/Boogie-app/rafapinta/ (senha:
`rafapinta`). Começa vazio: sem faixas, marcos ou compromissos de exemplo.

Sincroniza pelo mesmo Firebase, na coleção `pato_settings`, em docs com o
prefixo `rafapinta__` (o app só lê esses). Um branch `claude/...` que mexe
só em `rafapinta/` é levado pro branch principal e publicado sozinho pelo
workflow `rafapinta-publicar.yml`. Detalhes em `rafapinta/README.md` e
`rafapinta/CLAUDE.md`; ícones: `python3 rafapinta/tools/make_icons.py`.

# ✅ Tarefas

Listas de tarefas simples, com visual de app da Apple (Lembretes). Abre em
`tarefas.html`.

- **Abas** no topo: Casa (laranja), Banana Gold (amarelo), Produção Musical
  (roxo), DJ (rosa), Frisson (azul), Burocracia (marrom), Santa Teresa
  (verde), Imóveis (azul-piscina), Saúde física (vermelho) e Estúdio em casa
  (anil); o número é quanto falta fazer. Lista e tarefa padrão (as de Saúde
  física e Estúdio em casa vêm em `DEFAULT_LISTS`) entram uma vez nos
  aparelhos que já usam o app (`seeded`): se a lista já existe (mesmo nome,
  ignorando acento e maiúscula) usa ela, tarefa com o mesmo texto não
  duplica, e o que for apagado não volta. O **+** cria uma lista
  nova; tocar de novo na aba aberta (ou segurar) renomeia, troca a cor ou
  apaga.
- **Nova tarefa** (na lista ou no botão de baixo) e Enter: entra no fim das
  pendentes e o cursor fica lá pra emendar a próxima.
- Toca na **bolinha** pra concluir: ela enche com a cor da lista e a tarefa
  desce pra "concluídas" (toca de novo pra voltar). "Limpar" tira as
  concluídas; "Ocultar/Mostrar" esconde a seção.
- Toca no texto pra editar; apagar o texto todo (ou o ⓧ) remove a tarefa.
  Apagar sempre mostra **Desfazer** por 5 s.

Fica salvo **só no aparelho** (`localStorage`, chave `tarefas-v1`) — sem
login e sem nuvem, funciona offline. Ao mexer em `js/tarefas.js` ou
`css/tarefas.css`, suba o `?v=` do `tarefas.html`.

---

# 🎛️ Cycles Visual

Uma experiência 3D que conta uma história com o que você toca no **Elektron
Model:Cycles** (ou com uma música do aparelho). Abre em `cycles.html`.
Chrome ou Edge no computador/Android pra MIDI; no iPhone funciona com música
e microfone (sem MIDI, a Apple não deixa).

**Ligar:** Cycles no USB → *Settings → MIDI Config → Port Config*: saída USB e
*Output CC/NRPN* ligados. No app, **Conectar MIDI** e play. Sem o aparelho:
**Música** (toca um arquivo e analisa) ou **Demo**. **Tela cheia** (F; dois
toques, segurar o dedo ou Esc saem) deixa só a imagem.

## No computador (instalado, sem internet)

No **Chrome** ou no **Edge** (Windows ou Mac), abra o link e toque em
**Instalar no computador** (ou menu ⋮ → *Instalar Cycles Visual*; no Chrome há
também o ícone de instalar na barra de endereço). Ele vira um programa: ícone
no menu Iniciar / Aplicativos / Dock, janela própria, **F** pra tela cheia no
projetor. Na primeira abertura com internet, o app guarda tudo no computador
(código, 3D, análise e as obras do banco) — o ⚙ mostra "Pronto pra usar sem
internet ✓" — e daí em diante abre e funciona **sem rede**; quando houver
internet, se atualiza sozinho. O MIDI pede permissão uma vez. O ajudante
offline (`sw-cycles.js`) só cuida do `cycles.html`, sem mexer nos outros apps
do site. Atalhos de teclado listados no ⚙.

## MIDI que não chega

O app escuta **todas as entradas MIDI** ao mesmo tempo (o Cycles pode aparecer
com outro nome, atrás de uma interface ou de porta virtual) e abre cada porta
explicitamente. No ⚙ → *Entrada MIDI* cada porta mostra o estado: *recebendo
●*, *aberta · esperando* ou **ocupada por outro programa**. No **Windows**, um
aparelho MIDI só pode estar aberto em um programa por vez: com o Ableton
usando o Cycles, a porta fica ocupada. Saídas: fechar o Ableton; desligar
*Track/Sync/Remote* da entrada do Cycles nas preferências MIDI do Ableton; ou
repassar pelo **loopMIDI** (faixa MIDI no Ableton com entrada = Cycles,
monitor = In, saída = porta do loopMIDI). No Mac o MIDI é compartilhado e os
dois funcionam juntos.

## A história

No centro, uma escultura que respira e se transforma devagar (esfera, cubo,
toro, flor, rocha, lente), vestida com uma obra do banco. A apresentação anda
por **atos**, cada um com câmera, cor, cenário e formas próprios, e as trocas
escorregam em ~3 s:

1. **Gênese** — no escuro, a forma pequena e quieta, quase sem estrelas.
2. **Despertar** — ela cresce, as estrelas aparecem, a câmera começa a girar.
3. **Terra** — o chão surge; câmera rasante, olhando de baixo.
4. **Travessia** — túnel: o círculo do kick vem na sua direção.
5. **Tempestade** — o clímax: câmera rápida, cor quente, estilhaços.
6. **Dissolução** — vista de cima, a forma vira lente, tudo esfria.

Com **música de arquivo**, a análise vira um roteiro: blocos de 8 compassos;
os mais intensos da música são Tempestade, um fim calmo é Dissolução e o resto
anda pra frente em ordem (Gênese → Travessia). Ex.: intro → Gênese, drop →
Tempestade, breakdown → Terra, drop 2 → Tempestade, final → Dissolução. **Ao
vivo**, cada 16 compassos ou troca de pattern no Cycles é um ato novo (sem
clock, a cada ~40 s). A forma muda a cada 4 compassos. Tecla **X** avança o ato.

## O papel de cada instrumento (em qualquer ato)

| Instrumento | Na imagem |
| --- | --- |
| **kick** | só um **círculo 2D simples**, branco, que nasce no centro da tela e abre (~0,6 s); a cena 3D não reage ao kick |
| **snare** | distorção: uma onda circular atravessa a imagem, empurrando e separando as cores |
| **clap** | outra distorção: rasgos horizontais em 2–3 estalos rápidos (o "flam" do clap) |
| baixo | o chão ondula e a forma deforma por dentro |
| hi-hat | as estrelas piscam |
| lead | fita de luz na altura da nota |
| chord | a cor do ato varia e entra um anel gigante |
| voz | halos que sobem |
| acentos | a imagem acende (o que se destaca do entorno, seja qual for o instrumento) |
| drop | estilhaços, círculo grande e a câmera gira |

No Cycles, a trilha **SNARE** faz a distorção do snare e a **PERC** a do clap.

## Análise da música (`js/cycles-analise.js`)

A faixa inteira é analisada antes de tocar (~1 s por minuto), com limiares
relativos à própria música e pisos de volume:

- **kick × baixo** — ataque, release, click, harmônicos e queda da
  fundamental (o kick despenca de tom, o baixo não), separados dentro da
  própria música e usando a pulsação (kick no tempo, baixo no contratempo).
- **snare × clap** — candidatos com limiar baixo pra não perder acentuação; as
  posições do groove onde eles caem (ex.: 2 e 4) aceitam ataques mais fracos.
  Hi-hat sai pela cauda curta e por morar acima de 6 kHz. **Clap** = escuro
  (quase nada acima de 6 kHz) e com estalos colados; **caixa** = tem corpo
  (grave logo depois do ataque — mesmo em cima de um kick, comparando com um
  kick sozinho).
- **acentos** — batidas bem acima das mais fortes em volta (±2 s).
- hi-hat, chords, lead × vocal (a voz oscila), efeitos (riser e impacto).

Testes com faixas sintéticas com gabarito: house com clap (kick 63/64, clap
32/32, 0 falsos), break com caixa e pratos (kick 31/32, caixa 32/32, acentos
3/4), caixa e clap juntos (16/16 cada, sem confundir um com o outro), e uma
faixa só de baixo (nenhum kick inventado). No ⚙, **"O que a análise da música
encontrou"** mostra a linha do tempo por instrumento e o roteiro dos atos
aparece no monitor.

## Ajustes (⚙)

- **Sincronia da imagem** (−300 a +300 ms): o app já desconta o atraso de
  saída do áudio que o navegador informa; se ainda vier antes do som (caixa
  Bluetooth), puxe pra esquerda.
- **Movimento da imagem**: Suave (padrão), Médio, Intenso.
- **Modo**: Ao vivo (limpa), Rastro, Pintura (acumula; **C** limpa).
- Canal MIDI de cada trilha, CCs com **Aprender**, monitor MIDI.

## Banco de referências (`refs/`)

A obra que veste a escultura. Conjuntos em `refs/refs.json`: **Van Gogh**
(domínio público, Art Institute of Chicago), **Ismael Nery** (domínio público
no Brasil; Wikimedia Commons), **Arte aleatória** (`tools/random-art.py` e o
mesmo gerador ao vivo em JS — tecla **N**, e a cada drop), **Acervo (paredes)**
e **Minhas imagens** (adicionadas no ⚙, ficam só no aparelho). Troca a cada 16
compassos, na troca de pattern e no drop; **R** pula.

## Técnica

three.js r128 embutido em `js/vendor/` (MIT), cena em `js/cycles-3d.js`: a
cena é renderizada numa textura e um passe final aplica as distorções (snare,
clap, acento). Resolução interna ~1,2 Mpx. Ajustes no aparelho
(`localStorage`, chave `cycles-visual-v1`). Ao mexer nos arquivos, suba o
`?v=` no `cycles.html` e o `APP_VERSION` em `js/cycles.js` (aparece no ⚙).

---

# ✈️ Chegadas · DJs que eu recebo no Rio

App pra receber a galera de fora que vem tocar no Rio e ajudar a bookar.
Abre em `chegadas.html` (senha: `chegadas`, em `APP_PASSWORD` no topo de
`js/chegadas.js` — trava visitante casual, não é segurança de verdade).
Visual minimalista no jeito dos apps do iPhone: fonte do sistema, título
grande, listas agrupadas, abas embaixo, folhas que sobem e modo escuro
automático.

- **Chegadas** — quem vem, com o período (com ~ enquanto não está
  confirmado), de onde, quantas pessoas e as datas fechadas/em conversa.
  Status: *A confirmar* (sem data), *Previsto* (tem data, sem passagem),
  *Confirmado* (chave "Datas confirmadas" na ficha), *Chega hoje*, *No Rio*
  (dia X de Y) e *Partiu*. O **+** no alto recebe alguém novo. Embaixo, as
  próximas datas de todo mundo.
- **Ficha** (toca no nome) — viagem (país, cidade, pessoas, previsão,
  chegada e partida com dia/hora/voo), estadia (onde fica, transfer),
  **datas no Rio** (casa/festa, bairro, cachê, contato e status: sondando →
  proposta → fechado → tocou, ou caiu), **checklist** no jeito do Lembretes,
  contato (WhatsApp, Instagram, e-mail, link), bio e notas. Tudo grava
  sozinho ao sair do campo.
- **Mensagens prontas** — *Boas-vindas* (em inglês, pra pessoa, com
  chegada, onde fica e as datas fechadas) e *Oferecer* (em português, pras
  casas, com período, bio, link e Instagram — também sai de cada data, já
  com o WhatsApp da casa). O texto abre editável, com "Abrir no WhatsApp" e
  "Copiar"; assina "Beno" até alguém trocar.
- **Agenda** — mês a mês, no jeito do Calendário: uma linha colorida por
  pessoa nos dias em que ela está no Rio (tracejada enquanto é previsão),
  um ponto em cada data (vazado enquanto não fecha), hoje em vermelho e os
  feriados do mês numa linha embaixo (Carnaval incluído). No computador os
  nomes aparecem dentro do dia. Toca num dia pra ver quem está aqui e
  marcar uma data nele. O **+** marca uma data nova.

Primeiras fichas (`SEED_GUESTS` e `SEED_GIGS` no `js/chegadas.js`), com o
que foi combinado no WhatsApp: **Antônio Castro** (C4STRO, Portugal,
~30/12 → ~17/01; ainda sem gig, pediu contatos no Rio; Arquivo/Vicky em
conversa), **Pitaya Sound System** (Guido, ~28/01 → ~21/02) e **Juuuupi**
(Zoja e Mila, da Eslovênia, vindo da Bahia, ~19/02 → ~27/02, ficam lá em
casa; gig dia 20/02 em conversa). Telefones não vão no código (o site é
público): ficam só na ficha, que grava no Firebase.

Sincroniza pelo mesmo projeto Firebase **sem mexer nas regras**: os
registros moram na coleção `pato_settings` (já liberada) com ids
`ch__guests__…`, `ch__gigs__…` e `ch__config__geral`. Sem nuvem, segue
salvando no aparelho e sobe o pendente quando conectar (o pontinho ao lado
do relógio fica verde quando está sincronizado). Ícones:
`node tools/make_chegadas_icons.mjs`. Ao mexer em `js/chegadas.js`/
`css/chegadas.css`, suba o `?v=` do `chegadas.html` e, junto, o
`data-build` do `<html>` e o `BUILD` no topo do JS (os três iguais).
