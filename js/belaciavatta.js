/* Bela Ciavatta · finalização do álbum — lógica do app.
   Mesma base do app da Banana Gold: grava no aparelho e sincroniza pelo
   Firestore quando dá. Três tipos de registro, todos guardados na
   coleção pato_settings (veja HOST_COLLECTION) como "bc__<tipo>__<id>":
   - tracks:     as faixas do álbum (ordem, etapa, áudio, to-do, notas);
   - events:     compromissos do calendário (estúdio, ensaio, entrega...);
   - milestones: os marcos do road map.
   Os marcos padrão vêm embutidos (SEED_MILESTONES); o que a equipe edita
   por cima vira um doc com o mesmo id, e apagar grava { deleted: true }
   pra ele não voltar. */

(() => {
  "use strict";

  /* BUILD tem que ser igual ao data-build do belaciavatta.html: suba os
     dois juntos com o ?v=. Se o HTML velho carregar o JS novo (cache),
     recarrega uma vez em vez de travar. */
  const BUILD = "25";
  const ICON_PLAY = '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M7 4.9v14.2a.9.9 0 0 0 1.4.8l11-7.1a.9.9 0 0 0 0-1.6l-11-7.1A.9.9 0 0 0 7 4.9Z"/></svg>';
  const ICON_PAUSE = '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><rect x="6" y="4.5" width="4" height="15" rx="1"/><rect x="14" y="4.5" width="4" height="15" rx="1"/></svg>';
  if (document.documentElement.dataset.build !== BUILD) {
    const tried = (() => { try { return sessionStorage.getItem("bc_build_reload") === BUILD; } catch (err) { return false; } })();
    if (!tried) {
      try { sessionStorage.setItem("bc_build_reload", BUILD); } catch (err) {}
      fetch(location.href, { cache: "reload" }).catch(() => {}).finally(() => location.reload());
      return;
    }
  }

  /* Mesmo projeto Firebase dos outros apps, em coleções separadas (bc_*)
     — veja o README pras regras. */
  const firebaseConfig = {
    apiKey: "AIzaSyBq_x9Mfyv0aT-wblKcbWScUGn1htCg_3g",
    authDomain: "frisson-agenda.firebaseapp.com",
    projectId: "frisson-agenda",
    storageBucket: "frisson-agenda.firebasestorage.app",
    messagingSenderId: "28732138318",
    appId: "1:28732138318:web:67e28575aa1040770f741f",
  };

  // Trava simples: segura visitante casual, não é segurança de verdade.
  const APP_PASSWORD = "belaciavatta";
  const UNLOCK_KEY = "bc_unlocked_v1";
  const LOCAL_KEY = "bc_local_v1";
  const OPEN_KEY = "bc_open_v1";
  const MAX_AUDIO = 300 * 1024 * 1024;

  const WEEKDAY_NAMES = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
  const WEEKDAY_SHORT = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
  const MONTH_NAMES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

  /* etapas de cada faixa, na ordem em que ela anda até ficar pronta */
  const STAGES = [
    { id: "demo", nome: "Demo" },
    { id: "arranjo", nome: "Arranjo" },
    { id: "gravacao", nome: "Gravação" },
    { id: "mix", nome: "Mix" },
    { id: "master", nome: "Master" },
    { id: "pronta", nome: "Pronta" },
  ];
  const STAGE_INDEX = Object.fromEntries(STAGES.map((s, i) => [s.id, i]));
  const STAGE_NAME = Object.fromEntries(STAGES.map((s) => [s.id, s.nome]));
  const stageVar = (id) => `var(--st-${id in STAGE_INDEX ? id : "demo"})`;

  const EVENT_TYPES = [
    { id: "estudio", nome: "Estúdio / gravação" },
    { id: "ensaio", nome: "Ensaio" },
    { id: "mix", nome: "Mix" },
    { id: "master", nome: "Master" },
    { id: "reuniao", nome: "Reunião" },
    { id: "entrega", nome: "Entrega / prazo" },
    { id: "lancamento", nome: "Lançamento" },
    { id: "outro", nome: "Outro" },
  ];
  const EVENT_TYPE_NAME = Object.fromEntries(EVENT_TYPES.map((t) => [t.id, t.nome]));

  /* checklist que dá pra jogar numa faixa com um toque */
  const TODO_TEMPLATE = [
    "Fechar letra",
    "Fechar arranjo",
    "Gravar voz guia",
    "Gravar instrumentos",
    "Gravar voz final",
    "Edição e afinação",
    "Mix aprovada",
    "Master aprovada",
    "Ficha técnica / créditos",
    "ISRC e metadados",
  ];

  /* Road map: "FINALIZAÇÃO - Ponto de Partida", a programação diária da
     planilha da Bela (semanas de 7, 14 e 21/12). Cada semana é uma etapa;
     cada atividade é um item com o horário e já vai pra agenda do dia
     (dia + hora de início). Horários seguidos com a mesma atividade viram
     um item só. Versões anteriores ficam em OLD_SEED_MS. */
  const RM_TITULO = "Programação diária";
  const RM_SUB = "7 a 27/12";
  const RM_COMBINADOS = [];
  const SEED_MILESTONES = {
    "rm3-s1": {
      titulo: "Semana de 7/12", inicio: "2026-12-07", data: "2026-12-13",
      passos: [
        ["qua 9/12", "Percussões — Beno — Cartola", "2026-12-09", "10:30", "10h30–12h30"],
        ["qua 9/12", "Preparar baixo", "2026-12-09", "12:30", "12h30–13h00"],
        ["qua 9/12", "Baixo — Beno — Tem Jeito Não", "2026-12-09", "13:00", "13h00–15h00"],
        ["qua 9/12", "Baixo — Beno — Uma", "2026-12-09", "15:00", "15h00–16h30"],
        ["qua 9/12", "Edições — Beno e Bela", "2026-12-09", "16:30", "16h30–18h00"],
        ["qui 10/12", "Percussões — Beno — Uma", "2026-12-10", "10:30", "10h30–12h30"],
        ["qui 10/12", "Sopros — Frigideira — Cartola", "2026-12-10", "13:00", "13h00–16h00"],
        ["sex 11/12", "Voz — Chermont — Moço", "2026-12-11", "11:00", "11h00–12h30"],
        ["sex 11/12", "Voz — Chermont — Romance", "2026-12-11", "12:30", "12h30–14h00"],
        ["dom 13/12", "Violão — Frigideira — Uma", "2026-12-13", "10:00", "10h00–11h30"],
        ["dom 13/12", "Violão — Frigideira — Tem Jeito Não", "2026-12-13", "11:30", "11h30–13h30"],
        ["dom 13/12", "Violão e voz — Frigideira — Adeus Por Despedida", "2026-12-13", "13:30", "13h30–15h00"],
      ],
    },
    "rm3-s2": {
      titulo: "Semana de 14/12", inicio: "2026-12-14", data: "2026-12-20",
      passos: [
        ["seg 14/12", "Teclado — Beno — Uma", "2026-12-14", "16:00", "16h00–18h30"],
        ["seg 14/12", "Backing vocal — Beno — Nada", "2026-12-14", "14:30", "14h30–15h30", true],
        ["seg 14/12", "Backing vocal — Beno — Romance", "2026-12-14", "15:30", "15h30–16h30", true],
        ["ter 15/12", "Edições — Dudu e Beno", "2026-12-15", "10:00", "10h00–18h30"],
        ["qua 16/12", "Edições — Dudu e Beno", "2026-12-16", "10:00", "10h00–18h30"],
        ["qui 17/12", "Edições — Dudu e Beno", "2026-12-17", "10:00", "10h00–18h30"],
        ["sex 18/12", "Edições — Bela, Dudu e Beno", "2026-12-18", "10:00", "10h00–12h30"],
        ["sex 18/12", "Voz — Chermont — Cartola", "2026-12-18", "13:00", "13h00–15h00"],
        ["sex 18/12", "Voz — Chermont — Uma", "2026-12-18", "15:00", "15h00–17h00"],
      ],
    },
    "rm3-s3": {
      titulo: "Semana de 21/12", inicio: "2026-12-21", data: "2026-12-27",
      passos: [
        ["seg 21/12", "Cavaco — Frigideira — Cartola", "2026-12-21", "10:00", "10h00–13h00"],
        ["seg 21/12", "Beno: edições", "2026-12-21", "14:00", "14h00–18h00"],
        ["ter 22/12", "Voz — Chermont — Guarnice", "2026-12-22", "10:00", "10h00–12h00"],
        ["ter 22/12", "Palmas — Beno — Guarnice", "2026-12-22", "12:00", "12h00–13h30"],
        ["ter 22/12", "Percussões — Beno — Guarnice", "2026-12-22", "13:30", "13h30–15h00"],
        ["ter 22/12", "Beno: arquivos no Drive", "2026-12-22", "13:00", "13h00–17h30"],
        ["qua 23/12", "Edições e fechamento do ano — Bela, Dudu e Beno", "2026-12-23", "10:00", "10h00–17h00"],
      ],
    },
  };
  Object.entries(SEED_MILESTONES).forEach(([id, m], i) => {
    m.passos = (m.passos || []).map(([g, t, dia, hora, h, feito], k) => ({ id: `${id}-${k + 1}`, g, t, dia: dia || "", hora: hora || "", h: h || "", feito: !!feito }));
    Object.assign(m, { status: "aberto", obs: "", data: "", ordem: i + 1, ...m });
  });
  // marcos de versões anteriores (genéricos e o cronograma V1 de 7
  // semanas): se alguém editou, não voltam
  const OLD_SEED_MS = new Set([
    "ms-repertorio", "ms-preproducao", "ms-gravacao", "ms-mix", "ms-master", "ms-arte", "ms-distribuicao", "ms-divulgacao", "ms-lancamento",
    "rm-s1", "rm-s2", "rm-s3", "rm-s4", "rm-s5", "rm-s6", "rm-s7", "rm-meta-mix", "rm-meta-master", "rm-meta-limite",
    "rm-d-0911", "rm-d-1011", "rm-d-1111", "rm-d-1211",
    "rm2-s1", "rm2-s2", "rm2-s3", "rm2-s4", "rm2-depois", "rm2-meta-prod", "rm2-meta-mix", "rm2-meta-master",
  ]);

  /* Faixas que já vêm no app: os bounces da pasta BOUNCES no Google Drive
     (https://drive.google.com/drive/folders/1LMmr416ktsMHmQD1AK-cDilvwiMybh6H).
     [id, título, id do arquivo no Drive, nome do arquivo, tamanho]. Pra
     tocar aqui, os arquivos precisam estar em "Qualquer pessoa com o link".
     O que a equipe edita vira um doc com o mesmo id por cima; apagar grava
     { deleted: true } pra faixa não voltar. */
  /* Demos: os bounces da pasta oficial no Google Drive (DEMOS_FOLDER), na
     ordem do repertório. Cada um em versão leve (AAC 192k, ~5 MB) servida
     junto com o app — toca na hora no celular; o ↗ abre o WAV no Drive.
     [id, título, arquivo em audio/belaciavatta/2612/, id do WAV no Drive,
     nome do WAV, tamanho da versão leve]. A ordem pode ser mudada no app
     (arrastando) e fica salva na nuvem por cima desta. */
  const DEMOS_FOLDER = "https://drive.google.com/drive/folders/1LMmr416ktsMHmQD1AK-cDilvwiMybh6H";
  const SEED_TRACKS = Object.fromEntries([
    ["s2-guarnice", "Guarnice", "guarnice", "14GZmx-6AAyOeliNwA0H5cjrJRcL94yeI", "Bela Ciavatta - Guarnice v2.wav", 1881900],
    ["s2-ponto-de-partida", "Ponto de Partida", "ponto-de-partida", "1LUH193xuDBsCfTGMYZTCy7xWqJB7Ah_G", "Bela Ciavatta - Ponto de Partida.wav", 4774877],
    ["s2-adeus-por-despedida", "Adeus Por Despedida", "adeus-por-despedida", "1ibthkKXtc3V9KiHrJZTIJWezy_UDgFsy", "Bela Ciavatta - Adeus por despedida v2 .wav", 7164262],
    ["s2-uma", "Uma", "uma", "1ant9J1QZzIR9GdyNJ5fvBVa0jAPT_aWo", "Bela Ciavatta - Uma .wav", 4414690],
    ["s2-nada", "Nada", "nada", "1xASwe6UC_yCIn_VGiObHnYP_3eEMt7ur", "Bela Ciavatta - Nada .wav", 4782080],
    ["s2-romance", "Romance", "romance", "1k2tgxtky9anM3z9swZ075g3xG_kJt2MS", "Bela Ciavatta - Romance v3.wav", 5541942],
    ["s2-amor-uma-vez-que-parte", "Amor Uma Vez Que Parte", "amor-uma-vez-que-parte", "1L9jLUTj2SBUKRXa9JRh_trgi72XLthMV", "Bela Ciavatta - Amor uma vez que parte .wav", 4286609],
    ["s2-moco", "Moço", "moco", "1Eb6TmNDlMfKXkYcM_VK82XsGln0yiZ-I", "Bela Ciavatta - Moco v2.0.wav", 5683643],
    ["s2-preciso-me-encontrar", "Preciso Me Encontrar", "preciso-me-encontrar", "1kfZ10UMeewQjp5yWdztHDibM01ETtXi8", "Bela Ciavatta - Preciso me Encontrar.wav", 3436176],
    ["s2-tem-jeito-nao", "Tem Jeito Não", "tem-jeito-nao", "1TV8zOAVDxRGFxqZvE-KE7wK9Xm1qgKZp", "Bela Ciavatta - TJN V2.wav", 4951716],
  ].map(([id, titulo, arq, fid, nome, tamanho], i) => [id, {
    titulo, ordem: i + 1, etapa: "demo", todos: [], notas: "",
    audio: {
      url: `audio/belaciavatta/2612/${arq}.m4a`,
      link: `https://drive.google.com/file/d/${fid}/view`,
      nome, tamanho, origem: "app", fid,
    },
  }]));

  /* Repertório do álbum, na ordem combinada. Cada música guarda o que
     falta pra finalizar (itens marcáveis) e anotações livres. */
  const SEED_REP = Object.fromEntries([
    "Guarnice", "Ponto de Partida", "Adeus Por Despedida", "Uma", "Nada", "Romance",
    "Amor Uma Vez Que Parte", "Quem Para Repara", "Moço", "Preciso Ir", "Tem Jeito Não",
  ].map((titulo, i) => [`rep-${String(i + 1).padStart(2, "0")}`, { titulo, ordem: i + 1, falta: [], notas: "" }]));
  const REP_OPEN_KEY = "bc_rep_open_v1";

  /* ── estado ────────────────────────────────────────────── */
  const today = new Date();
  const todayKey = keyFromDate(today);
  let view = { year: today.getFullYear(), month: today.getMonth() + 1 };
  const COLS = ["tracks", "events", "milestones", "rep"];
  const emptyCols = () => ({ tracks: {}, events: {}, milestones: {}, rep: {} });
  let stored = emptyCols();
  let pending = emptyCols();
  let tracks = {};
  let events = {};
  let milestones = {};
  let rep = {};
  let currentTab = "";
  let todoFilter = "abertos";
  let activeDayKey = null;
  let activeEventId = null;
  let activeMsId = null;
  let openGroups = new Set();
  try { openGroups = new Set(JSON.parse(localStorage.getItem(OPEN_KEY) || "[]")); } catch (err) {}

  function rebuild() {
    const tr = {};
    Object.entries(SEED_TRACKS).forEach(([id, t]) => { tr[id] = { ...t }; });
    Object.entries(stored.tracks).forEach(([id, t]) => {
      // bounces da primeira leva (nov/25): saíram da pasta, não voltam
      if (id.startsWith("seed-")) return;
      if (!t || t.deleted) { delete tr[id]; return; }
      const merged = { ...(tr[id] || {}), ...t };
      // faixa da base editada antes das versões leves: o áudio gravado
      // ainda é o WAV do Drive — troca pela versão leve
      const seed = SEED_TRACKS[id];
      if (seed && t.audio && t.audio.origem === "drive" && (t.audio.url || "").includes(seed.audio.fid)) merged.audio = seed.audio;
      tr[id] = merged;
    });
    tracks = tr;
    events = {};
    Object.entries(stored.events).forEach(([id, e]) => { if (e && !e.deleted) events[id] = e; });
    const ms = {};
    Object.entries(SEED_MILESTONES).forEach(([id, m]) => { ms[id] = { ...m }; });
    Object.entries(stored.milestones).forEach(([id, m]) => {
      if (OLD_SEED_MS.has(id)) return;
      if (!m || m.deleted) delete ms[id];
      else ms[id] = { ...(ms[id] || {}), ...m };
    });
    milestones = ms;
    const rp = {};
    Object.entries(SEED_REP).forEach(([id, r]) => { rp[id] = { ...r }; });
    Object.entries(stored.rep || {}).forEach(([id, r]) => {
      if (!r || r.deleted) delete rp[id];
      else rp[id] = { ...(rp[id] || {}), ...r };
    });
    rep = rp;
  }

  /* ── armazenamento: nuvem com reserva no aparelho ───────── */
  /* Sem coleções próprias: os dados moram em `pato_settings`, que as
     regras do projeto já liberam e o app do Pato só usa o doc
     "templates". Cada registro vira um doc "bc__<tipo>__<id>", então não
     encosta em nada do Pato e não precisa mexer nas regras do Firebase. */
  const HOST_COLLECTION = "pato_settings";
  const DOC_PREFIX = "bc__";
  let db, hostCol = null, doc, onSnapshot, writeBatch;
  const docRef = (col, id) => doc(hostCol, `${DOC_PREFIX}${col}__${id}`);
  let fbApp = null, fbUser = null;
  let cloudReady = false;
  let warnedLocal = false;

  function loadLocal() {
    try {
      const raw = JSON.parse(localStorage.getItem(LOCAL_KEY) || "null");
      if (!raw) return;
      stored = { ...emptyCols(), ...(raw.stored || {}) };
      pending = { ...emptyCols(), ...(raw.pending || {}) };
    } catch (err) {}
  }

  function saveLocal() {
    try { localStorage.setItem(LOCAL_KEY, JSON.stringify({ stored, pending })); } catch (err) {}
  }

  function hasPending() {
    return COLS.some((c) => Object.keys(pending[c]).length);
  }

  /* changes: { tracks?: {id: doc|null}, events?: ..., milestones?: ... } —
     null apaga. Grava na hora no aparelho (a tela responde sem esperar)
     e manda pra nuvem num writeBatch só. */
  async function write(changes) {
    Object.entries(changes).forEach(([col, items]) => {
      Object.entries(items).forEach(([id, entry]) => {
        if (entry) stored[col][id] = entry;
        else delete stored[col][id];
        if (!cloudReady) pending[col][id] = entry;
      });
    });
    saveLocal();
    renderAll(true);
    if (cloudReady) {
      try {
        const batch = writeBatch(db);
        Object.entries(changes).forEach(([col, items]) => {
          Object.entries(items).forEach(([id, entry]) => {
            if (entry) batch.set(docRef(col, id), entry);
            else batch.delete(docRef(col, id));
          });
        });
        await batch.commit();
        return "cloud";
      } catch (err) {
        console.error(err);
        Object.entries(changes).forEach(([col, items]) => {
          Object.entries(items).forEach(([id, entry]) => { pending[col][id] = entry; });
        });
        saveLocal();
        goLocal(err && err.code);
        return "local";
      }
    }
    if (!warnedLocal) {
      warnedLocal = true;
      showToast("Salvo neste aparelho — sobe pra nuvem quando a conexão voltar.");
    }
    return "local";
  }

  async function flushPending() {
    if (!hasPending()) return;
    const batch = writeBatch(db);
    Object.entries(pending).forEach(([col, items]) => {
      Object.entries(items).forEach(([id, entry]) => {
        if (entry) batch.set(docRef(col, id), entry);
        else batch.delete(docRef(col, id));
      });
    });
    try {
      await batch.commit();
      const n = COLS.reduce((sum, c) => sum + Object.keys(pending[c]).length, 0);
      pending = emptyCols();
      saveLocal();
      showToast(`${n} alteração(ões) feitas offline enviadas pra nuvem.`);
    } catch (err) {
      console.error(err);
    }
  }

  function goLocal(reason) {
    cloudReady = false;
    renderSync();
    if (reason) console.warn("Bela Ciavatta em modo local:", reason);
    if (!warnedLocal) {
      warnedLocal = true;
      showToast("Sem nuvem agora — tudo segue salvo neste aparelho.");
    }
  }

  function startSync() {
    onSnapshot(hostCol, (snap) => {
      const next = emptyCols();
      snap.forEach((d) => {
        if (!d.id.startsWith(DOC_PREFIX)) return;
        const rest = d.id.slice(DOC_PREFIX.length);
        const cut = rest.indexOf("__");
        const col = rest.slice(0, cut), id = rest.slice(cut + 2);
        if (cut > 0 && next[col]) next[col][id] = d.data();
      });
      // as alterações offline ainda não estão no snapshot
      COLS.forEach((col) => {
        Object.entries(pending[col]).forEach(([id, entry]) => {
          if (entry) next[col][id] = entry;
          else delete next[col][id];
        });
      });
      stored = next;
      if (!cloudReady) {
        cloudReady = true;
        renderSync();
        flushPending();
      }
      saveLocal();
      renderAll();
    }, (err) => {
      console.error(err);
      goLocal(err && err.code);
    });
  }

  async function connectFirebase() {
    try {
      const [appMod, authMod, fsMod] = await Promise.all([
        import("https://www.gstatic.com/firebasejs/10.13.0/firebase-app.js"),
        import("https://www.gstatic.com/firebasejs/10.13.0/firebase-auth.js"),
        import("https://www.gstatic.com/firebasejs/10.13.0/firebase-firestore.js"),
      ]);
      doc = fsMod.doc;
      onSnapshot = fsMod.onSnapshot;
      writeBatch = fsMod.writeBatch;

      fbApp = appMod.initializeApp(firebaseConfig, "belaciavatta");
      const auth = authMod.getAuth(fbApp);
      db = fsMod.getFirestore(fbApp);
      hostCol = fsMod.collection(db, HOST_COLLECTION);

      authMod.signInAnonymously(auth).catch((err) => goLocal(err && err.code));
      let started = false;
      authMod.onAuthStateChanged(auth, (user) => {
        fbUser = user;
        if (user && !started) {
          started = true;
          startSync();
        }
      });
    } catch (err) {
      goLocal("Firebase indisponível");
    }
  }

  /* ── helpers ───────────────────────────────────────────── */
  function pad2(n) { return String(n).padStart(2, "0"); }
  function dateKey(y, m, d) { return `${y}-${pad2(m)}-${pad2(d)}`; }
  function keyFromDate(dt) { return dateKey(dt.getFullYear(), dt.getMonth() + 1, dt.getDate()); }
  function dateFromKey(key) {
    const [y, m, d] = key.split("-").map(Number);
    return new Date(y, m - 1, d);
  }
  function daysBetween(fromKey, toKey) {
    return Math.round((dateFromKey(toKey) - dateFromKey(fromKey)) / 86400000);
  }
  function shortBr(key) {
    const dt = dateFromKey(key);
    return `${WEEKDAY_SHORT[dt.getDay()]} ${dt.getDate()}/${dt.getMonth() + 1}`;
  }
  function formatBr(key) {
    const dt = dateFromKey(key);
    return `${WEEKDAY_NAMES[dt.getDay()]}, ${dt.getDate()} de ${MONTH_NAMES[dt.getMonth()]}`;
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }
  function newId(prefix) {
    return `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  }
  function fmtSize(n) {
    if (!n) return "";
    return n > 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.round(n / 1024)} KB`;
  }
  function fmtTime(sec) {
    if (!isFinite(sec) || sec < 0) return "0:00";
    const m = Math.floor(sec / 60), s = Math.floor(sec % 60);
    return `${m}:${pad2(s)}`;
  }
  function fileTitle(name) {
    return name.replace(/\.[a-z0-9]{2,5}$/i, "").replace(/[_]+/g, " ").trim() || "Faixa nova";
  }
  function countdown(key) {
    const d = daysBetween(todayKey, key);
    if (d === 0) return "hoje";
    if (d === 1) return "amanhã";
    if (d === -1) return "ontem";
    return d > 0 ? `em ${d} dias` : `${-d} dias atrás`;
  }

  /* ── consultas ─────────────────────────────────────────── */
  function albumOrder() {
    return Object.entries(tracks).sort(([, a], [, b]) => (a.ordem || 0) - (b.ordem || 0) || String(a.titulo).localeCompare(String(b.titulo)));
  }
  function trackNum(id) {
    return albumOrder().findIndex(([tid]) => tid === id) + 1;
  }
  function todosOf(t) { return Array.isArray(t.todos) ? t.todos : []; }
  function nextOrdem() {
    return Object.values(tracks).reduce((mx, t) => Math.max(mx, t.ordem || 0), 0) + 1;
  }
  function msOrder() {
    return Object.entries(milestones).sort(([, a], [, b]) => (a.ordem || 0) - (b.ordem || 0));
  }
  function eventsOnDay(key) {
    return Object.entries(events).filter(([, e]) => e.data === key).sort(([, a], [, b]) => String(a.hora || "").localeCompare(String(b.hora || "")));
  }
  function milestonesOnDay(key) {
    return Object.entries(milestones).filter(([, m]) => m.data === key);
  }
  /* Tarefas (itens do road map e do to-do das faixas) podem ganhar dia e
     horário: aí aparecem no calendário. ref = { src: "ms" | "tr", pid, iid } */
  function taskListOf(src, pid) {
    if (src === "ms") return milestones[pid] && Array.isArray(milestones[pid].passos) ? milestones[pid].passos : [];
    return tracks[pid] ? todosOf(tracks[pid]) : [];
  }
  function taskParentTitle(src, pid) {
    if (src === "ms") return milestones[pid] ? `Road map · ${milestones[pid].titulo}` : "Road map";
    return tracks[pid] ? `To-do · ${trackNum(pid)}. ${tracks[pid].titulo}` : "To-do";
  }
  function scheduledTasks() {
    const out = [];
    Object.entries(milestones).forEach(([pid]) => taskListOf("ms", pid).forEach((x) => { if (x.dia) out.push({ src: "ms", pid, iid: x.id, x }); }));
    Object.entries(tracks).forEach(([pid]) => taskListOf("tr", pid).forEach((x) => { if (x.dia) out.push({ src: "tr", pid, iid: x.id, x }); }));
    return out;
  }
  function tasksOnDay(key) {
    return scheduledTasks().filter((r) => r.x.dia === key).sort((a, b) => String(a.x.hora || "").localeCompare(String(b.x.hora || "")));
  }
  function whenLabel(x) {
    if (!x.dia) return "";
    const dt = dateFromKey(x.dia);
    return `${WEEKDAY_SHORT[dt.getDay()]} ${dt.getDate()}/${dt.getMonth() + 1}${x.hora ? ` · ${x.hora}` : ""}`;
  }
  async function updateTask(src, pid, iid, patch) {
    const list = taskListOf(src, pid).map((x) => (x.id === iid ? { ...x, ...patch } : x));
    if (src === "ms") await savePassos(pid, list);
    else await saveTrack(pid, { todos: list });
  }
  async function deleteTask(src, pid, iid) {
    const list = taskListOf(src, pid).filter((x) => x.id !== iid);
    if (src === "ms") await savePassos(pid, list);
    else await saveTrack(pid, { todos: list });
  }
  function trackDoc(id, patch) {
    return { ...tracks[id], ...patch, atualizado: Date.now() };
  }
  async function saveTrack(id, patch, okMsg) {
    if (!tracks[id]) return;
    await write({ tracks: { [id]: trackDoc(id, patch) } });
    if (okMsg) showToast(okMsg);
  }

  /* ── render ────────────────────────────────────────────── */
  /* Se alguém está digitando num campo, a tela só redesenha quando a
     pessoa sai dele — senão a sincronização roubaria o foco. */
  let renderDeferred = false;
  function typing() {
    const a = document.activeElement;
    return a && a.closest && a.closest(".view") && /^(INPUT|TEXTAREA)$/.test(a.tagName) && a.type !== "checkbox" && a.type !== "file";
  }
  document.addEventListener("focusout", () => {
    setTimeout(() => { if (renderDeferred && !typing()) { renderDeferred = false; renderAll(); } }, 0);
  });

  function safe(name, fn) {
    try { fn(); } catch (err) { console.error(`render ${name}:`, err); }
  }

  function renderAll(force) {
    rebuild();
    if (!force && typing()) { renderDeferred = true; return; }
    if (rmDrag || sortDrag) { renderDeferred = true; return; }
    safe("hero", renderHero);
    safe("demos", renderDemos);
    safe("calendar", renderCalendar);
    safe("upcoming", renderUpcoming);
    safe("roadmap", renderRoadmap);
    safe("todo", renderTodo);
    safe("repertorio", renderRep);
    safe("day", () => { if (!dayPanel.hidden && activeDayKey) renderDayItems(); });
    safe("sync", renderSync);
    safe("player", syncPlayerBar);
  }

  function renderSync() {
    const el = document.getElementById("sync-dot");
    el.classList.toggle("is-cloud", cloudReady);
    el.classList.toggle("is-local", !cloudReady);
    el.title = cloudReady ? "Sincronizado na nuvem" : "Salvando neste aparelho";
  }

  function renderHero() {
    const list = Object.values(tracks);
    const el = document.getElementById("hero-progress");
    if (!list.length) { el.innerHTML = ""; return; }
    // progresso: média de quanto cada faixa já andou nas etapas
    const pct = Math.round((list.reduce((s, t) => s + (STAGE_INDEX[t.etapa] || 0), 0) / (list.length * (STAGES.length - 1))) * 100);
    const prontas = list.filter((t) => t.etapa === "pronta").length;
    const abertos = list.reduce((s, t) => s + todosOf(t).filter((x) => !x.feito).length, 0);
    el.innerHTML = `<div class="bar"><span style="width:${pct}%"></span></div>
      <div class="lbl">${pct}% do álbum · ${prontas}/${list.length} faixas prontas · ${abertos} pendência${abertos === 1 ? "" : "s"}</div>`;
  }

  /* ── abas ──────────────────────────────────────────────── */
  function setTab(name) {
    currentTab = name;
    document.body.classList.toggle("is-home", !name);
    document.querySelectorAll(".tab").forEach((b) => b.classList.toggle("is-active", b.dataset.tab === name));
    document.querySelectorAll(".view").forEach((v) => { v.hidden = v.id !== `view-${name}`; });
    if (name) {
      try { history.replaceState(null, "", `#${name}`); } catch (err) {}
    } else {
      try { history.replaceState(null, "", location.pathname + location.search); } catch (err) {}
    }
    window.scrollTo(0, 0);
  }
  document.querySelectorAll(".tab").forEach((b) => b.addEventListener("click", () => setTab(b.dataset.tab)));
  document.getElementById("back-btn").addEventListener("click", () => setTab(""));
  document.getElementById("home-btn").addEventListener("click", () => setTab(""));

  /* ── arrastar pra mudar a ordem (Demos e Repertório) ──────
     Pela alça ⋮⋮, com dedo ou mouse. A linha terracota mostra se cai
     antes ou depois; ao soltar, onDrop(ids na nova ordem). */
  let sortDrag = null;
  function makeSortable(listEl, itemSel, onDrop) {
    function clear() { listEl.querySelectorAll(".drop-before, .drop-after").forEach((el) => el.classList.remove("drop-before", "drop-after")); }
    function frame() {
      const d = sortDrag;
      if (!d || d.list !== listEl) return;
      const edge = 90;
      if (d.y < edge) window.scrollBy(0, -Math.ceil((edge - d.y) / 6));
      else if (d.y > window.innerHeight - edge) window.scrollBy(0, Math.ceil((d.y - (window.innerHeight - edge)) / 6));
      d.ghost.style.transform = `translate(${d.x - d.offX}px, ${d.y - d.offY}px)`;
      clear();
      d.target = null;
      const el = document.elementFromPoint(d.x, d.y);
      const item = el && el.closest(itemSel);
      if (item && item !== d.item && listEl.contains(item)) {
        const r = item.getBoundingClientRect();
        const before = d.y < r.top + r.height / 2;
        item.classList.add(before ? "drop-before" : "drop-after");
        d.target = { id: item.dataset.id, before };
      }
      d.raf = requestAnimationFrame(frame);
    }
    function end(apply) {
      const d = sortDrag;
      if (!d || d.list !== listEl) return;
      cancelAnimationFrame(d.raf);
      d.ghost.remove();
      d.item.classList.remove("is-dragging");
      document.body.classList.remove("is-dragging");
      clear();
      sortDrag = null;
      if (apply && d.target) {
        const ids = [...listEl.querySelectorAll(itemSel)].map((el) => el.dataset.id).filter((id) => id !== d.id);
        let at = ids.indexOf(d.target.id);
        if (!d.target.before) at += 1;
        ids.splice(at, 0, d.id);
        onDrop(ids);
      } else if (renderDeferred) { renderDeferred = false; renderAll(); }
    }
    listEl.addEventListener("pointerdown", (e) => {
      const h = e.target.closest("[data-sort-handle]");
      if (!h || sortDrag || rmDrag) return;
      const item = h.closest(itemSel);
      if (!item || !listEl.contains(item)) return;
      e.preventDefault();
      const r = item.getBoundingClientRect();
      const ghost = item.cloneNode(true);
      ghost.classList.add("drag-ghost");
      ghost.style.width = `${r.width}px`;
      ghost.style.left = "0px";
      ghost.style.top = "0px";
      document.body.appendChild(ghost);
      item.classList.add("is-dragging");
      document.body.classList.add("is-dragging");
      sortDrag = { list: listEl, item, id: item.dataset.id, ghost, x: e.clientX, y: e.clientY, offX: e.clientX - r.left, offY: e.clientY - r.top, target: null };
      try { h.setPointerCapture(e.pointerId); } catch (err) {}
      sortDrag.raf = requestAnimationFrame(frame);
    });
    window.addEventListener("pointermove", (e) => {
      if (!sortDrag || sortDrag.list !== listEl) return;
      e.preventDefault();
      sortDrag.x = e.clientX;
      sortDrag.y = e.clientY;
    }, { passive: false });
    window.addEventListener("pointerup", () => end(true));
    window.addEventListener("pointercancel", () => end(false));
  }

  /* ══ DEMOS ═════════════════════════════════════════════ */
  const demoList = document.getElementById("demo-list");
  const uploads = {};          // id → % de upload em andamento
  const localUrls = new Map(); // id → blob: URL do áudio guardado no aparelho

  /* na lista só o essencial: upload em andamento, sem áudio ou só no
     aparelho. Nome do arquivo e tamanho ficam no menu ⋯ */
  function audioBadge(id, t) {
    if (uploads[id] != null) return `<span data-prog="${esc(id)}">${uploads[id]}%</span>`;
    const a = t.audio;
    if (!a) return "<span>sem áudio</span>";
    if (a.local) return "<b>só neste aparelho</b>";
    return "";
  }
  function audioInfo(t) {
    const a = t.audio;
    if (!a) return "";
    return [a.nome, fmtSize(a.tamanho), a.origem === "app" ? "versão leve · WAV original no ↗" : a.origem === "dropbox" ? "Dropbox" : a.origem === "drive" ? "Google Drive" : a.link ? "link" : ""].filter(Boolean).map(esc).join(" · ");
  }
  const openTools = new Set();

  function renderDemos() {
    const list = albumOrder();
    if (!list.length) {
      demoList.innerHTML = `<li class="empty">Nenhuma faixa ainda. Escreva o nome acima ou escolha os áudios (cada arquivo vira uma faixa).</li>`;
      return;
    }
    demoList.innerHTML = list.map(([id, t], i) => {
      if (t.audio && t.audio.local) preloadLocal(id);
      const can = !!(t.audio && (t.audio.url || localUrls.has(id)));
      const playing = player.id === id && !audio.paused;
      const todos = todosOf(t);
      const open = todos.filter((x) => !x.feito).length;
      return `<li class="demo${player.id === id ? " is-playing" : ""}${openTools.has(id) ? " show-tools" : ""}" data-id="${esc(id)}">
        <span class="drag-handle" data-act="drag" data-sort-handle aria-label="Arrastar" title="Arrastar pra mudar a ordem">⋮⋮</span>
        <span class="demo-num">${i + 1}</span>
        <button class="play-btn" type="button" data-act="play" ${can || (t.audio && t.audio.local) ? "" : "disabled"} aria-label="${playing ? "Pausar" : "Tocar"}">${playing ? ICON_PAUSE : ICON_PLAY}</button>
        <div class="demo-main">
          <input class="demo-title" type="text" value="${esc(t.titulo)}" data-act="rename" aria-label="Nome da faixa" />
          <div class="demo-meta">
            <span class="stage" style="--st:${stageVar(t.etapa)}">${esc(STAGE_NAME[t.etapa] || "Demo")}</span>
            ${audioBadge(id, t)}
            ${open ? `<span>${open} to-do</span>` : ""}
          </div>
        </div>
        <button class="mini more-btn" type="button" data-act="more" aria-label="Mais opções" aria-expanded="${openTools.has(id)}">⋯</button>
        <div class="demo-tools">
          ${t.audio ? `<span class="demo-file">${audioInfo(t)}</span>` : ""}
          <button class="mini" type="button" data-act="up" ${i === 0 ? "disabled" : ""} aria-label="Subir">↑</button>
          <button class="mini" type="button" data-act="down" ${i === list.length - 1 ? "disabled" : ""} aria-label="Descer">↓</button>
          <button class="mini" type="button" data-act="upload" title="${t.audio ? "Trocar o áudio" : "Subir áudio"}">${t.audio ? "trocar" : "+ áudio"}</button>
          <button class="mini" type="button" data-act="link" title="Colar link do Google Drive ou Dropbox">🔗</button>
          ${t.audio && t.audio.link ? `<a class="mini" href="${esc(t.audio.link)}" target="_blank" rel="noopener" title="Abrir o original">↗</a>` : ""}
          <button class="mini" type="button" data-act="todo" title="Ver o to-do da faixa">✓</button>
          <button class="mini danger" type="button" data-act="delete" aria-label="Apagar faixa">×</button>
        </div>
      </li>`;
    }).join("");
  }

  async function addTracks(filesArg) {
    const input = document.getElementById("d-titulo");
    const fileInput = document.getElementById("d-file");
    const files = filesArg || Array.from(fileInput.files || []);
    const titulo = input.value.trim();
    if (!files.length && !titulo) { input.focus(); showToast("Escreva o nome da faixa ou escolha um áudio."); return; }
    let ordem = nextOrdem();
    const created = [];
    const changes = {};
    if (!files.length) {
      const id = newId("f");
      changes[id] = { titulo, ordem, etapa: "demo", todos: [], notas: "", criado: Date.now() };
      created.push([id, null]);
    } else {
      files.forEach((file, i) => {
        const id = newId("f");
        const nome = files.length === 1 && titulo ? titulo : fileTitle(file.name);
        changes[id] = { titulo: nome, ordem: ordem + i, etapa: "demo", todos: [], notas: "", criado: Date.now() };
        created.push([id, file]);
      });
    }
    input.value = "";
    fileInput.value = "";
    await write({ tracks: changes });
    showToast(created.length > 1 ? `${created.length} faixas adicionadas.` : "Faixa adicionada.");
    for (const [id, file] of created) if (file) await uploadAudio(id, file);
  }

  async function swapOrder(id, dir) {
    const list = albumOrder();
    const i = list.findIndex(([tid]) => tid === id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= list.length) return;
    // renumera tudo pra não ficar ordem repetida
    const ids = list.map(([tid]) => tid);
    [ids[i], ids[j]] = [ids[j], ids[i]];
    const changes = {};
    ids.forEach((tid, k) => { if ((tracks[tid].ordem || 0) !== k + 1) changes[tid] = trackDoc(tid, { ordem: k + 1 }); });
    await write({ tracks: changes });
  }

  async function deleteTrack(id) {
    const t = tracks[id];
    if (!t) return;
    if (!window.confirm(`Apagar a faixa "${t.titulo}"? O áudio e o to-do dela somem também.`)) return;
    if (player.id === id) closePlayer();
    await write({ tracks: { [id]: SEED_TRACKS[id] ? { deleted: true } : null } });
    if (t.audio) removeAudioFile(id, t.audio);
    showToast("Faixa apagada.");
  }

  let uploadTarget = null;
  const audioInput = document.getElementById("audio-input");
  audioInput.addEventListener("change", () => {
    const file = audioInput.files && audioInput.files[0];
    audioInput.value = "";
    if (file && uploadTarget) uploadAudio(uploadTarget, file);
    uploadTarget = null;
  });

  makeSortable(demoList, ".demo[data-id]", (ids) => {
    const changes = {};
    ids.forEach((tid, k) => { if (tracks[tid] && (tracks[tid].ordem || 0) !== k + 1) changes[tid] = trackDoc(tid, { ordem: k + 1 }); });
    if (Object.keys(changes).length) write({ tracks: changes });
  });

  demoList.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-act]");
    const row = e.target.closest("[data-id]");
    if (!btn || !row) return;
    const id = row.dataset.id;
    const act = btn.dataset.act;
    if (act === "play") togglePlay(id);
    else if (act === "up") swapOrder(id, -1);
    else if (act === "down") swapOrder(id, 1);
    else if (act === "upload") { uploadTarget = id; audioInput.click(); }
    else if (act === "link") linkAudio(id);
    else if (act === "delete") deleteTrack(id);
    else if (act === "more") {
      if (openTools.has(id)) openTools.delete(id); else openTools.add(id);
      row.classList.toggle("show-tools");
      btn.setAttribute("aria-expanded", row.classList.contains("show-tools"));
    }
    else if (act === "todo") { openGroups.add(id); saveOpen(); setTab("todo"); renderTodo(); scrollToGroup(id); }
  });
  demoList.addEventListener("change", (e) => {
    if (e.target.dataset.act !== "rename") return;
    const id = e.target.closest("[data-id]").dataset.id;
    const v = e.target.value.trim();
    if (v && tracks[id] && v !== tracks[id].titulo) saveTrack(id, { titulo: v });
    else if (tracks[id]) e.target.value = tracks[id].titulo;
  });
  demoList.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && e.target.dataset.act === "rename") e.target.blur();
  });

  document.getElementById("d-save").addEventListener("click", () => addTracks());
  document.getElementById("d-titulo").addEventListener("keydown", (e) => { if (e.key === "Enter") addTracks(); });
  document.getElementById("d-file").addEventListener("change", (e) => { if (e.target.files.length) addTracks(); });

  // arrastar áudios pra aba (computador)
  const demosView = document.getElementById("view-demos");
  demosView.addEventListener("dragover", (e) => { e.preventDefault(); demosView.classList.add("drop-hover"); });
  demosView.addEventListener("dragleave", (e) => { if (!demosView.contains(e.relatedTarget)) demosView.classList.remove("drop-hover"); });
  demosView.addEventListener("drop", (e) => {
    e.preventDefault();
    demosView.classList.remove("drop-hover");
    const files = Array.from(e.dataTransfer.files || []).filter((f) => /^audio\//.test(f.type) || /\.(wav|mp3|aiff?|flac|m4a)$/i.test(f.name));
    if (files.length) addTracks(files);
  });

  /* ── áudio: Firebase Storage, com reserva no aparelho ───── */
  function idb() {
    return new Promise((res, rej) => {
      const r = indexedDB.open("bc_audio", 1);
      r.onupgradeneeded = () => r.result.createObjectStore("files");
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
  }
  async function idbDo(mode, fn) {
    const db2 = await idb();
    return new Promise((res, rej) => {
      const tx = db2.transaction("files", mode);
      const req = fn(tx.objectStore("files"));
      tx.oncomplete = () => res(req && req.result);
      tx.onerror = () => rej(tx.error);
    });
  }

  let storageMod = null;
  async function storage() {
    if (!fbApp || !fbUser) throw new Error("sem nuvem");
    if (!storageMod) storageMod = await import("https://www.gstatic.com/firebasejs/10.13.0/firebase-storage.js");
    const st = storageMod.getStorage(fbApp);
    st.maxUploadRetryTime = 20000;
    st.maxOperationRetryTime = 20000;
    return { mod: storageMod, st };
  }

  function setProgress(id, pct) {
    uploads[id] = pct;
    const el = document.querySelector(`[data-prog="${CSS.escape(id)}"]`);
    if (el) el.textContent = `${pct}%`;
  }

  async function uploadAudio(id, file) {
    if (!tracks[id]) return;
    if (file.size > MAX_AUDIO) { showToast(`Arquivo grande demais (${fmtSize(file.size)}). Máximo 300 MB — use um link do Drive.`); return; }
    const old = tracks[id].audio;
    setProgress(id, 0);
    renderDemos();
    let a;
    try {
      const { mod, st } = await storage();
      const path = `bg_demos/bc-${id}/${Date.now()}-${file.name.replace(/[^\w.\-]+/g, "_")}`;
      const task = mod.uploadBytesResumable(mod.ref(st, path), file, { contentType: file.type || "audio/wav" });
      await new Promise((res, rej) => {
        // se nada andar em 25 s, a nuvem não está aceitando: desiste
        let last = 0, stall = setTimeout(() => task.cancel(), 25000);
        task.on("state_changed", (snap) => {
          if (snap.bytesTransferred > last) {
            last = snap.bytesTransferred;
            clearTimeout(stall);
            stall = setTimeout(() => task.cancel(), 60000);
          }
          setProgress(id, Math.round((snap.bytesTransferred / snap.totalBytes) * 100));
        }, (err) => { clearTimeout(stall); rej(err); }, () => { clearTimeout(stall); res(); });
      });
      a = { url: await mod.getDownloadURL(task.snapshot.ref), path, nome: file.name, tamanho: file.size };
    } catch (err) {
      const code = (err && (err.code || err.message)) || "";
      console.warn("Storage indisponível, guardando no aparelho:", code);
      const motivo = /unauthorized/.test(code) ? "as regras do Storage ainda não liberam"
        : /sem nuvem/.test(code) ? "sem conexão com a nuvem"
        : "o Storage da nuvem não respondeu";
      try {
        await idbDo("readwrite", (os) => os.put(file, id));
        a = { local: true, nome: file.name, tamanho: file.size };
        if (localUrls.has(id)) URL.revokeObjectURL(localUrls.get(id));
        localUrls.set(id, URL.createObjectURL(file));
        showToast(`Áudio guardado só neste aparelho — ${motivo}. Dá pra usar 🔗 com um link do Drive.`);
      } catch (err2) {
        console.error(err2);
        delete uploads[id];
        renderDemos();
        showToast("Não deu pra guardar o áudio. Tenta um arquivo menor ou um link do Drive.");
        return;
      }
    }
    delete uploads[id];
    if (!tracks[id]) return;
    await saveTrack(id, { audio: a }, a.local ? null : `Áudio salvo (${fmtSize(file.size)}).`);
    if (old && old.path !== a.path) removeAudioFile(id, old, a.local);
  }

  async function removeAudioFile(id, a, keepLocal) {
    try {
      if (a.path) {
        const { mod, st } = await storage();
        await mod.deleteObject(mod.ref(st, a.path));
      }
      if (a.local && !keepLocal) {
        await idbDo("readwrite", (os) => os.delete(id));
        if (localUrls.has(id)) { URL.revokeObjectURL(localUrls.get(id)); localUrls.delete(id); }
      }
    } catch (err) {
      console.warn("não deu pra apagar o áudio antigo", err);
    }
  }

  /* Áudio do aparelho vira blob: URL antes do toque — o Safari do iPhone
     só deixa tocar se o play acontece direto no toque. */
  const loadingLocal = new Set();
  function preloadLocal(id) {
    if (localUrls.has(id) || loadingLocal.has(id)) return;
    loadingLocal.add(id);
    idbDo("readonly", (os) => os.get(id)).then((blob) => {
      if (!blob) return;
      localUrls.set(id, URL.createObjectURL(blob));
      renderDemos();
    }).catch(() => {}).finally(() => loadingLocal.delete(id));
  }

  /* Link do Google Drive / Dropbox no lugar do upload. No Drive o arquivo
     precisa estar em "Qualquer pessoa com o link"; acima de ~100 MB o
     Drive mostra um aviso antes do download e não toca aqui. */
  function audioFromLink(raw) {
    const link = raw.trim();
    let u;
    try { u = new URL(link); } catch (err) { return null; }
    const host = u.hostname.replace(/^www\./, "");
    if (/(^|\.)drive\.google\.com$/.test(host) || host === "docs.google.com") {
      const m = u.pathname.match(/\/d\/([\w-]{10,})/) || [null, u.searchParams.get("id")];
      if (!m[1]) return null;
      return { url: `https://drive.google.com/uc?export=download&id=${m[1]}`, link, nome: "Google Drive", origem: "drive" };
    }
    if (/(^|\.)dropbox\.com$/.test(host)) {
      u.searchParams.delete("dl");
      u.searchParams.set("raw", "1");
      return { url: u.toString(), link, nome: decodeURIComponent(u.pathname.split("/").pop() || "Dropbox"), origem: "dropbox" };
    }
    if (/\.(wav|aiff?|mp3|flac|m4a|ogg)(\?|$)/i.test(u.pathname)) {
      return { url: link, link, nome: decodeURIComponent(u.pathname.split("/").pop()), origem: "link" };
    }
    return null;
  }

  async function linkAudio(id) {
    const t = tracks[id];
    if (!t) return;
    const raw = window.prompt(`Cole o link do áudio de "${t.titulo}" (Google Drive ou Dropbox).\nNo Drive, compartilhe como "Qualquer pessoa com o link".`, (t.audio && t.audio.link) || "");
    if (raw == null || !raw.trim()) return;
    const a = audioFromLink(raw);
    if (!a) { showToast("Não reconheci esse link. Use um link de compartilhamento do Google Drive ou do Dropbox."); return; }
    const old = t.audio;
    await saveTrack(id, { audio: a }, "Link salvo. Toque no ▶ pra ouvir.");
    if (old && (old.path || old.local)) removeAudioFile(id, old);
  }

  /* ── player ────────────────────────────────────────────── */
  const audio = new Audio();
  audio.preload = "metadata";
  const player = { id: null };
  const plBar = document.getElementById("player-bar");
  const plToggle = document.getElementById("pl-toggle");
  const plSeek = document.getElementById("pl-seek");
  let seeking = false;

  /* Arquivo do Drive: primeiro pela API do Drive (com a chave do app —
     responde com Range, que o Safari do iPhone exige pra tocar), depois
     pelos endereços de download comuns, que funcionam em outros
     navegadores. Se um falhar, o player tenta o próximo. */
  function driveIdOf(a) {
    const m = `${a.url || ""} ${a.link || ""}`.match(/(?:id=|\/d\/)([\w-]{10,})/);
    return m && m[1];
  }
  function sourcesOf(id) {
    const t = tracks[id];
    if (!t || !t.audio) return [];
    const a = t.audio;
    if (a.local) return localUrls.has(id) ? [localUrls.get(id)] : [];
    if (blobUrls.has(id)) return [blobUrls.get(id)];
    if (a.origem === "drive") {
      const fid = driveIdOf(a);
      if (fid) return [driveApiUrl(fid)];
    }
    return a.url ? [a.url] : [];
  }
  function srcOf(id) { return sourcesOf(id)[0] || ""; }
  function driveApiUrl(fid) {
    return `https://www.googleapis.com/drive/v3/files/${fid}?alt=media&key=${firebaseConfig.apiKey}`;
  }

  /* Plano B (Safari do iPhone): se o streaming do Drive falhar, baixa o
     arquivo inteiro pela API (que libera CORS), guarda em memória e toca
     a cópia. Da segunda vez em diante toca na hora. */
  const blobUrls = new Map();
  const downloading = new Map(); // id → % baixado
  async function downloadAndPlay(id) {
    const t = tracks[id];
    const fid = t && t.audio && driveIdOf(t.audio);
    if (!fid || downloading.has(id)) return;
    downloading.set(id, 0);
    syncPlayerBar();
    try {
      const res = await fetch(driveApiUrl(fid));
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const total = Number(res.headers.get("content-length")) || (t.audio.tamanho || 0);
      const reader = res.body && res.body.getReader ? res.body.getReader() : null;
      let blob;
      if (reader) {
        const chunks = [];
        let got = 0;
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          chunks.push(value);
          got += value.length;
          if (total) {
            const pct = Math.min(99, Math.round((got / total) * 100));
            if (pct !== downloading.get(id)) { downloading.set(id, pct); syncPlayerBar(); }
          }
        }
        blob = new Blob(chunks, { type: res.headers.get("content-type") || "audio/wav" });
      } else {
        blob = await res.blob();
      }
      blobUrls.set(id, URL.createObjectURL(blob));
      downloading.delete(id);
      if (player.id === id) {
        srcList = [blobUrls.get(id)];
        srcIdx = 0;
        audio.src = blobUrls.get(id);
        audio.play().catch((err) => {
          // fora do toque o iPhone pode barrar o play: aí um toque resolve
          if (err && err.name === "NotAllowedError") showToast("Pronto — toque no ▶ pra tocar.");
        });
      }
      syncPlayerBar();
    } catch (err) {
      console.warn(err);
      downloading.delete(id);
      syncPlayerBar();
      showToast("Não deu pra baixar do Drive. Confira se o arquivo está em \"Qualquer pessoa com o link\".");
    }
  }
  let srcList = [], srcIdx = 0;
  function playable() {
    return albumOrder().filter(([id]) => srcOf(id)).map(([id]) => id);
  }

  function playTrack(id) {
    const src = srcOf(id);
    if (!src) {
      if (tracks[id] && tracks[id].audio && tracks[id].audio.local) showToast("Esse áudio está guardado em outro aparelho.");
      return;
    }
    player.id = id;
    srcList = sourcesOf(id);
    srcIdx = 0;
    audio.src = src;
    tryPlay();
    if ("mediaSession" in navigator) {
      try {
        navigator.mediaSession.metadata = new MediaMetadata({ title: tracks[id].titulo, artist: "Bela Ciavatta", album: "álbum · demos" });
      } catch (err) {}
    }
    syncPlayerBar();
    renderDemos();
  }

  function togglePlay(id) {
    if (player.id === id && audio.src) {
      if (audio.paused) audio.play().catch(() => {});
      else audio.pause();
      return;
    }
    playTrack(id);
  }

  function step(dir) {
    const list = playable();
    if (!list.length) return;
    const i = list.indexOf(player.id);
    const j = i < 0 ? 0 : i + dir;
    if (j < 0) { audio.currentTime = 0; return; }
    if (j >= list.length) { audio.pause(); return; }
    playTrack(list[j]);
  }

  function closePlayer() {
    audio.pause();
    audio.removeAttribute("src");
    audio.load();
    player.id = null;
    syncPlayerBar();
    renderDemos();
  }

  function syncPlayerBar() {
    const t = player.id && tracks[player.id];
    plBar.hidden = !t;
    document.body.classList.toggle("has-player", !!t);
    if (!t) return;
    document.getElementById("pl-title").textContent = `${trackNum(player.id)}. ${t.titulo}`;
    document.getElementById("pl-sub").textContent = downloading.has(player.id)
      ? `carregando… ${downloading.get(player.id)}%`
      : `${STAGE_NAME[t.etapa] || "Demo"} · ${(t.audio && t.audio.nome) || ""}`;
    plToggle.innerHTML = audio.paused ? ICON_PLAY : ICON_PAUSE;
    plToggle.setAttribute("aria-label", audio.paused ? "Tocar" : "Pausar");
  }

  audio.addEventListener("play", () => { syncPlayerBar(); renderDemos(); });
  audio.addEventListener("pause", () => { syncPlayerBar(); renderDemos(); });
  audio.addEventListener("ended", () => step(1));
  audio.addEventListener("loadedmetadata", () => { document.getElementById("pl-dur").textContent = fmtTime(audio.duration); });
  audio.addEventListener("timeupdate", () => {
    document.getElementById("pl-cur").textContent = fmtTime(audio.currentTime);
    if (!seeking && audio.duration) plSeek.value = Math.round((audio.currentTime / audio.duration) * 1000);
  });
  function tryPlay() {
    audio.play().catch((err) => {
      console.warn(err);
      // erro de arquivo cai no "error" abaixo, que tenta o próximo endereço
      if (err && err.name === "NotAllowedError") showToast("Toque no ▶ de novo pra tocar.");
    });
  }

  audio.addEventListener("error", () => {
    if (!player.id) return;
    if (srcIdx + 1 < srcList.length) {
      srcIdx++;
      audio.src = srcList[srcIdx];
      tryPlay();
      return;
    }
    const t = tracks[player.id];
    const drive = t && t.audio && t.audio.origem === "drive";
    if (drive && !blobUrls.has(player.id)) { downloadAndPlay(player.id); return; }
    audio.pause();
    syncPlayerBar();
    renderDemos();
    showToast(drive
      ? "Não abriu: no Drive, o arquivo precisa estar em \"Qualquer pessoa com o link\"."
      : "Não deu pra carregar esse áudio.");
  });
  plSeek.addEventListener("input", () => { seeking = true; });
  plSeek.addEventListener("change", () => {
    if (audio.duration) audio.currentTime = (plSeek.value / 1000) * audio.duration;
    seeking = false;
  });
  plToggle.addEventListener("click", () => { if (player.id) togglePlay(player.id); });
  document.getElementById("pl-prev").addEventListener("click", () => {
    if (audio.currentTime > 3) audio.currentTime = 0;
    else step(-1);
  });
  document.getElementById("pl-next").addEventListener("click", () => step(1));
  document.getElementById("pl-close").addEventListener("click", closePlayer);
  if ("mediaSession" in navigator) {
    try {
      navigator.mediaSession.setActionHandler("previoustrack", () => step(-1));
      navigator.mediaSession.setActionHandler("nexttrack", () => step(1));
      navigator.mediaSession.setActionHandler("play", () => audio.play().catch(() => {}));
      navigator.mediaSession.setActionHandler("pause", () => audio.pause());
    } catch (err) {}
  }

  /* ══ CALENDÁRIO ════════════════════════════════════════ */
  const calGrid = document.getElementById("cal-grid");

  function renderCalendar() {
    const { year, month } = view;
    document.getElementById("month-label").textContent = `${MONTH_NAMES[month - 1]} ${year}`;
    const first = new Date(year, month - 1, 1);
    const start = new Date(year, month - 1, 1 - first.getDay());
    const cells = [];
    for (let i = 0; i < 42; i++) {
      const dt = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
      if (i >= 35 && dt.getMonth() !== month - 1) break;
      const key = keyFromDate(dt);
      const chips = [
        ...milestonesOnDay(key).map(([, m]) => `<span class="cal-chip is-ms${m.status === "feito" ? " is-done" : ""}">◆ ${esc(m.titulo)}</span>`),
        ...eventsOnDay(key).map(([, e]) => `<span class="cal-chip${e.feito ? " is-done" : ""}">${e.hora ? esc(e.hora) + " " : ""}${esc(e.titulo)}</span>`),
        ...tasksOnDay(key).map((r) => `<span class="cal-chip is-task${r.x.feito ? " is-done" : ""}">${r.x.hora ? esc(r.x.hora) + " " : ""}${esc(r.x.t)}</span>`),
      ];
      const more = chips.length > 3 ? `<span class="cal-chip">+${chips.length - 2}</span>` : "";
      cells.push(`<button type="button" class="cal-day${dt.getMonth() !== month - 1 ? " is-out" : ""}${key === todayKey ? " is-today" : ""}" data-day="${key}">
        <span class="cal-num">${dt.getDate()}</span>
        ${chips.length > 3 ? chips.slice(0, 2).join("") + more : chips.join("")}
      </button>`);
    }
    calGrid.innerHTML = cells.join("");
  }

  function shiftMonth(delta) {
    let m = view.month + delta, y = view.year;
    if (m < 1) { m = 12; y--; }
    if (m > 12) { m = 1; y++; }
    view = { year: y, month: m };
    renderCalendar();
  }
  document.getElementById("prev-month").addEventListener("click", () => shiftMonth(-1));
  document.getElementById("next-month").addEventListener("click", () => shiftMonth(1));
  document.getElementById("today-btn").addEventListener("click", () => {
    view = { year: today.getFullYear(), month: today.getMonth() + 1 };
    renderCalendar();
  });
  calGrid.addEventListener("click", (e) => {
    const cell = e.target.closest("[data-day]");
    if (cell) openDay(cell.dataset.day);
  });

  function itemRow(kind, id, x) {
    const dt = dateFromKey(x.data);
    const done = kind === "ms" ? x.status === "feito" : !!x.feito;
    const late = !done && x.data < todayKey;
    const t = x.trackId && tracks[x.trackId];
    const sub = kind === "ms"
      ? `Marco do road map · ${countdown(x.data)}`
      : [EVENT_TYPE_NAME[x.tipo] || "Compromisso", x.hora, t ? `faixa ${trackNum(x.trackId)}. ${t.titulo}` : "", countdown(x.data)].filter(Boolean).join(" · ");
    return `<div class="item${done ? " is-done" : ""}" data-kind="${kind}" data-id="${esc(id)}">
      <div class="item-date">${dt.getDate()}<small>${MONTH_NAMES[dt.getMonth()].slice(0, 3)} · ${WEEKDAY_SHORT[dt.getDay()]}</small></div>
      <button type="button" class="item-main" data-act="open" style="text-align:left">
        <div class="item-title">${esc(x.titulo)}</div>
        <div class="item-sub">${esc(sub)}</div>
      </button>
      ${kind === "ms" ? `<span class="badge is-ms">marco</span>` : `<input type="checkbox" data-act="done" ${done ? "checked" : ""} aria-label="Feito" />`}
      ${late ? `<span class="badge is-late">atrasado</span>` : ""}
    </div>`;
  }

  function taskRow(r) {
    const x = r.x;
    const dt = dateFromKey(x.dia);
    const late = !x.feito && x.dia < todayKey;
    const sub = [taskParentTitle(r.src, r.pid), x.hora, countdown(x.dia)].filter(Boolean).join(" · ");
    return `<div class="item is-task${x.feito ? " is-done" : ""}" data-kind="task" data-src="${r.src}" data-pid="${esc(r.pid)}" data-iid="${esc(r.iid)}">
      <div class="item-date">${dt.getDate()}<small>${MONTH_NAMES[dt.getMonth()].slice(0, 3)} · ${WEEKDAY_SHORT[dt.getDay()]}</small></div>
      <button type="button" class="item-main" data-act="open" style="text-align:left">
        <div class="item-title">${esc(x.t)}</div>
        <div class="item-sub">${esc(sub)}</div>
      </button>
      <input type="checkbox" data-act="done" ${x.feito ? "checked" : ""} aria-label="Feito" />
      ${late ? `<span class="badge is-late">atrasado</span>` : ""}
    </div>`;
  }

  function renderUpcoming() {
    const all = [
      ...Object.entries(events).filter(([, e]) => e.data).map(([id, e]) => ["ev", id, e, !!e.feito]),
      ...Object.entries(milestones).filter(([, m]) => m.data).map(([id, m]) => ["ms", id, m, m.status === "feito"]),
      ...scheduledTasks().map((r) => ["task", r, { ...r.x, data: r.x.dia }, !!r.x.feito]),
    ].filter(([, , x, done]) => !done && (x.data >= todayKey || daysBetween(x.data, todayKey) <= 30))
      .sort((a, b) => a[2].data.localeCompare(b[2].data) || String(a[2].hora || "").localeCompare(String(b[2].hora || "")))
      .slice(0, 15);
    const el = document.getElementById("upcoming");
    el.innerHTML = all.length
      ? all.map(([kind, id, x]) => (kind === "task" ? taskRow(id) : itemRow(kind, id, x))).join("")
      : `<div class="empty">Nada marcado. Toque num dia do calendário pra marcar estúdio, ensaio, entrega...</div>`;
  }

  function onItemsClick(e) {
    const row = e.target.closest("[data-kind]");
    if (!row) return;
    const act = e.target.closest("[data-act]");
    if (!act || act.dataset.act !== "open") return;
    if (row.dataset.kind === "task") openTask(row.dataset.src, row.dataset.pid, row.dataset.iid);
    else if (row.dataset.kind === "ms") openMilestone(row.dataset.id);
    else { const ev = events[row.dataset.id]; if (ev) openDay(ev.data, row.dataset.id); }
  }
  function onItemsChange(e) {
    if (e.target.dataset.act !== "done") return;
    const row = e.target.closest("[data-kind]");
    if (row.dataset.kind === "task") { updateTask(row.dataset.src, row.dataset.pid, row.dataset.iid, { feito: e.target.checked }); return; }
    const id = row.dataset.id;
    if (!events[id]) return;
    write({ events: { [id]: { ...events[id], feito: e.target.checked } } });
  }
  ["upcoming", "day-items"].forEach((elId) => {
    const el = document.getElementById(elId);
    el.addEventListener("click", onItemsClick);
    el.addEventListener("change", onItemsChange);
  });

  /* ── painel do dia ─────────────────────────────────────── */
  const backdrop = document.getElementById("backdrop");
  const dayPanel = document.getElementById("day-panel");
  const msPanel = document.getElementById("ms-panel");
  const taskPanel = document.getElementById("task-panel");

  function openPanel(panel) {
    [dayPanel, msPanel, taskPanel].forEach((p) => { p.hidden = p !== panel; });
    backdrop.hidden = false;
  }
  function closePanels() {
    dayPanel.hidden = true;
    msPanel.hidden = true;
    taskPanel.hidden = true;
    activeTask = null;
    backdrop.hidden = true;
    activeDayKey = null;
    activeEventId = null;
    activeMsId = null;
  }
  backdrop.addEventListener("click", closePanels);
  document.querySelectorAll("[data-close]").forEach((b) => b.addEventListener("click", closePanels));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closePanels(); });

  /* ── ficha da tarefa: texto, dia e horário ── */
  let activeTask = null;
  function openTask(src, pid, iid) {
    const x = taskListOf(src, pid).find((it) => it.id === iid);
    if (!x) return;
    activeTask = { src, pid, iid };
    document.getElementById("tk-sub").textContent = taskParentTitle(src, pid);
    document.getElementById("tk-texto").value = x.t || "";
    document.getElementById("tk-dia").value = x.dia || "";
    document.getElementById("tk-hora").value = x.hora || "";
    document.getElementById("tk-feito").checked = !!x.feito;
    document.getElementById("tk-clear").hidden = !x.dia;
    openPanel(taskPanel);
  }
  document.getElementById("tk-save").addEventListener("click", async () => {
    if (!activeTask) return;
    const { src, pid, iid } = activeTask;
    const t = document.getElementById("tk-texto").value.trim();
    const dia = document.getElementById("tk-dia").value;
    const hora = dia ? document.getElementById("tk-hora").value : "";
    if (!t) { showToast("Escreva a tarefa."); return; }
    const antes = taskListOf(src, pid).find((it) => it.id === iid) || {};
    const patch = { t, dia, hora, feito: document.getElementById("tk-feito").checked };
    if (antes.dia !== dia || antes.hora !== hora) patch.h = "";
    await updateTask(src, pid, iid, patch);
    showToast(dia ? `Na agenda: ${whenLabel({ dia, hora })}.` : "Tarefa salva.");
    closePanels();
  });
  document.getElementById("tk-clear").addEventListener("click", async () => {
    if (!activeTask) return;
    const { src, pid, iid } = activeTask;
    await updateTask(src, pid, iid, { dia: "", hora: "", h: "" });
    showToast("Tirada da agenda.");
    closePanels();
  });
  document.getElementById("tk-delete").addEventListener("click", async () => {
    if (!activeTask || !window.confirm("Apagar essa tarefa?")) return;
    const { src, pid, iid } = activeTask;
    await deleteTask(src, pid, iid);
    showToast("Tarefa apagada.");
    closePanels();
  });

  document.getElementById("e-tipo").innerHTML = EVENT_TYPES.map((t) => `<option value="${t.id}">${esc(t.nome)}</option>`).join("");

  function fillTrackOptions(sel, selected) {
    sel.innerHTML = `<option value="">— nenhuma —</option>` + albumOrder().map(([id, t], i) => `<option value="${esc(id)}">${i + 1}. ${esc(t.titulo)}</option>`).join("");
    sel.value = selected && tracks[selected] ? selected : "";
  }

  function renderDayItems() {
    const key = activeDayKey;
    const rows = [
      ...milestonesOnDay(key).map(([id, m]) => itemRow("ms", id, m)),
      ...eventsOnDay(key).map(([id, ev]) => itemRow("ev", id, ev)),
      ...tasksOnDay(key).map(taskRow),
    ];
    document.getElementById("day-items").innerHTML = rows.join("") || `<div class="hint">Nada marcado nesse dia.</div>`;
  }

  function openDay(key, eventId) {
    activeDayKey = key;
    activeEventId = eventId && events[eventId] ? eventId : null;
    document.getElementById("day-title").textContent = formatBr(key);
    document.getElementById("day-sub").textContent = countdown(key);
    renderDayItems();
    const ev = activeEventId ? events[activeEventId] : null;
    document.getElementById("ev-form-title").textContent = ev ? "Editar compromisso" : "Novo compromisso";
    document.getElementById("e-titulo").value = ev ? ev.titulo : "";
    document.getElementById("e-tipo").value = ev ? ev.tipo || "outro" : "estudio";
    document.getElementById("e-data").value = ev ? ev.data : key;
    document.getElementById("e-hora").value = ev ? ev.hora || "" : "";
    document.getElementById("e-obs").value = ev ? ev.obs || "" : "";
    document.getElementById("e-feito").checked = ev ? !!ev.feito : false;
    fillTrackOptions(document.getElementById("e-track"), ev ? ev.trackId : "");
    document.getElementById("e-delete").hidden = !ev;
    openPanel(dayPanel);
    if (!ev) setTimeout(() => document.getElementById("e-titulo").focus(), 50);
  }

  document.getElementById("e-save").addEventListener("click", async () => {
    const titulo = document.getElementById("e-titulo").value.trim();
    const data = document.getElementById("e-data").value;
    if (!titulo) { showToast("Escreva o que é."); document.getElementById("e-titulo").focus(); return; }
    if (!data) { showToast("Escolha a data."); return; }
    const id = activeEventId || newId("e");
    const entry = {
      ...(events[id] || {}),
      titulo,
      data,
      tipo: document.getElementById("e-tipo").value,
      hora: document.getElementById("e-hora").value,
      trackId: document.getElementById("e-track").value,
      obs: document.getElementById("e-obs").value.trim(),
      feito: document.getElementById("e-feito").checked,
      atualizado: Date.now(),
    };
    await write({ events: { [id]: entry } });
    showToast(activeEventId ? "Compromisso atualizado." : "Compromisso marcado.");
    const [y, m] = data.split("-").map(Number);
    view = { year: y, month: m };
    renderCalendar();
    openDay(data);
  });
  document.getElementById("e-delete").addEventListener("click", async () => {
    if (!activeEventId || !window.confirm("Apagar esse compromisso?")) return;
    const key = activeDayKey;
    await write({ events: { [activeEventId]: null } });
    showToast("Apagado.");
    openDay(key);
  });

  /* ══ ROAD MAP ══════════════════════════════════════════ */
  function renderRoadmap() {
    const list = albumOrder();
    document.getElementById("rm-stages").innerHTML = STAGES.map((s) => {
      const n = list.filter(([, t]) => (t.etapa || "demo") === s.id).length;
      return `<div class="rm-stage" style="--st:var(--st-${s.id})"><b>${n}</b><span>${esc(s.nome)}</span></div>`;
    }).join("");
    document.getElementById("rm-matrix").innerHTML = list.length
      ? list.map(([id, t], i) => {
        const k = STAGE_INDEX[t.etapa] || 0;
        return `<div class="rm-row" title="${esc(STAGE_NAME[t.etapa] || "Demo")}">
          <span class="rm-row-name">${i + 1}. ${esc(t.titulo)}</span>
          <span class="rm-steps" style="--st:${stageVar(t.etapa)}">${STAGES.map((s, j) => `<i class="${j <= k ? "on" : ""}"></i>`).join("")}</span>
        </div>`;
      }).join("")
      : `<div class="empty">As faixas aparecem aqui quando entrarem na aba Demos.</div>`;

    const comb = document.getElementById("rm-combinados");
    comb.innerHTML = RM_COMBINADOS.map((c) => `<li>${esc(c)}</li>`).join("");
    comb.hidden = !RM_COMBINADOS.length;
    document.getElementById("rm-head").innerHTML = `${esc(RM_TITULO)} <span>${esc(RM_SUB)}</span>`;
    const ms = msOrder();
    document.getElementById("rm-list").innerHTML = ms.map(([id, m], i) => {
      const passos = passosOf(m);
      const done = passos.filter((x) => x.feito).length;
      const feito = m.status === "feito";
      const late = m.data && !feito && m.data < todayKey;
      const now = m.inicio && m.data && m.inicio <= todayKey && todayKey <= m.data;
      const open = msOpen.has(id) || (now && !msClosed.has(id));
      const quando = m.inicio && m.data && m.inicio !== m.data ? `${shortBr(m.inicio)} → ${shortBr(m.data)}` : m.data ? formatBr(m.data) : "";
      const sub = [
        quando,
        now ? (m.inicio === m.data ? "hoje" : "esta semana") : m.data && !feito ? countdown(m.inicio && m.inicio > todayKey ? m.inicio : m.data) : "",
      ].filter(Boolean).join(" · ");
      // passos agrupados, na ordem em que aparecem
      const groups = [];
      passos.forEach((x) => {
        let g = groups.find((gg) => gg.nome === (x.g || ""));
        if (!g) groups.push(g = { nome: x.g || "", itens: [] });
        g.itens.push(x);
      });
      const pct = passos.length ? Math.round((done / passos.length) * 100) : (feito ? 100 : 0);
      return `<li class="ms is-${esc(m.status || "aberto")}${m.meta ? " is-meta" : ""}${now ? " is-now" : ""}${open ? " is-open" : ""}" data-id="${esc(id)}">
        <div class="ms-bar" ${passos.length || m.obs ? `data-act="toggle" role="button" tabindex="0" aria-expanded="${open}"` : ""}>
          ${!passos.length ? `<input type="checkbox" data-act="meta-check" ${feito ? "checked" : ""} aria-label="Concluído" />` : ""}
          <div class="ms-bar-main">
            <div class="item-title">${esc(m.titulo)}</div>
            ${sub || late ? `<div class="item-sub">${esc(sub)}${late ? ` · <span class="late">atrasado</span>` : ""}</div>` : ""}
          </div>
          ${passos.length ? `<span class="ms-count${done === passos.length ? " is-full" : ""}">${done}/${passos.length}</span><span class="chevron" aria-hidden="true">▾</span>` : ""}
        </div>
        ${passos.length ? `<div class="ms-progress"><span style="width:${pct}%"></span></div>` : ""}
        <div class="ms-body">
          ${groups.map((g) => `
            ${g.nome ? `<div class="ms-group">${esc(g.nome)}</div>` : ""}
            ${g.itens.map((x) => `<div class="todo${x.feito ? " is-done" : ""}" data-passo="${esc(x.id)}">
              <span class="drag-handle" data-drag aria-label="Arrastar" title="Arrastar pra outra posição ou semana">⋮⋮</span>
              <input type="checkbox" data-act="check" ${x.feito ? "checked" : ""} aria-label="Feito" />
              ${x.h ? `<span class="todo-time">${esc(x.h)}</span>` : ""}
              <button type="button" class="todo-text todo-open" data-act="edit-task">${esc(x.t)}${x.dia && !x.h ? `<span class="todo-when">${esc(whenLabel(x))}</span>` : ""}</button>
              <button class="mini danger" type="button" data-act="del-passo" aria-label="Apagar item">×</button>
            </div>`).join("")}`).join("")}
          ${m.obs ? `<div class="ms-obs">${esc(m.obs).replace(/\n/g, "<br />")}</div>` : ""}
          <div class="todo-add">
            <input type="text" data-act="new-passo" placeholder="Novo item nesta etapa" autocomplete="off" aria-label="Novo item" />
            <button class="btn btn-primary btn-small" type="button" data-act="add-passo">+</button>
          </div>
          <div class="ms-tools">
            <button class="link-btn" type="button" data-act="open">editar etapa</button>
            <span>
              <button class="mini" type="button" data-act="up" ${i === 0 ? "disabled" : ""} aria-label="Subir">↑</button>
              <button class="mini" type="button" data-act="down" ${i === ms.length - 1 ? "disabled" : ""} aria-label="Descer">↓</button>
            </span>
          </div>
        </div>
      </li>`;
    }).join("") || `<li class="empty">Nenhum marco. Adicione abaixo.</li>`;
  }

  async function moveMs(id, dir) {
    const ids = msOrder().map(([mid]) => mid);
    const i = ids.indexOf(id), j = i + dir;
    if (i < 0 || j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j], ids[i]];
    const changes = {};
    ids.forEach((mid, k) => { if ((milestones[mid].ordem || 0) !== k + 1) changes[mid] = { ...milestones[mid], ordem: k + 1 }; });
    await write({ milestones: changes });
  }

  /* abre/fecha cada etapa; a semana atual abre sozinha (até alguém fechar) */
  const MS_OPEN_KEY = "bc_ms_open_v1";
  let msOpen = new Set(), msClosed = new Set();
  try {
    const raw = JSON.parse(localStorage.getItem(MS_OPEN_KEY) || "{}");
    msOpen = new Set(raw.open || []);
    msClosed = new Set(raw.closed || []);
  } catch (err) {}
  function saveMsOpen() {
    try { localStorage.setItem(MS_OPEN_KEY, JSON.stringify({ open: [...msOpen], closed: [...msClosed] })); } catch (err) {}
  }
  function passosOf(m) { return Array.isArray(m.passos) ? m.passos : []; }
  /* status acompanha o checklist: nada marcado = a fazer, alguma coisa =
     em andamento, tudo = concluído */
  function statusFor(passos, atual) {
    if (!passos.length) return atual || "aberto";
    const n = passos.filter((x) => x.feito).length;
    return n === passos.length ? "feito" : n ? "andamento" : "aberto";
  }
  async function savePassos(id, passos) {
    const m = milestones[id];
    if (!m) return;
    const status = statusFor(passos, m.status);
    await write({ milestones: { [id]: { ...m, passos, status, atualizado: Date.now() } } });
    if (status === "feito" && m.status !== "feito") showToast(`${m.titulo.split("·")[0].trim()} concluída ✓`);
  }
  function addPasso(id, input) {
    const m = milestones[id];
    const t = input.value.trim();
    if (!m || !t) { input.focus(); return; }
    input.value = "";
    input.blur();
    const passos = passosOf(m);
    savePassos(id, [...passos, { id: newId("p"), g: "Extra", t, feito: false }]);
    setTimeout(() => {
      const again = document.querySelector(`#rm-list [data-id="${CSS.escape(id)}"] [data-act="new-passo"]`);
      if (again) again.focus();
    }, 30);
  }

  const rmList = document.getElementById("rm-list");
  rmList.addEventListener("click", (e) => {
    const row = e.target.closest(".ms[data-id]");
    const act = e.target.closest("[data-act]");
    if (!row || !act) return;
    const id = row.dataset.id;
    const a = act.dataset.act;
    if (a === "toggle") {
      if (e.target.closest("input")) return;
      const isOpen = row.classList.toggle("is-open");
      act.setAttribute("aria-expanded", isOpen);
      if (isOpen) { msOpen.add(id); msClosed.delete(id); } else { msOpen.delete(id); msClosed.add(id); }
      saveMsOpen();
    }
    else if (a === "open") openMilestone(id);
    else if (a === "edit-task") openTask("ms", id, e.target.closest("[data-passo]").dataset.passo);
    else if (a === "up") moveMs(id, -1);
    else if (a === "down") moveMs(id, 1);
    else if (a === "add-passo") addPasso(id, row.querySelector('[data-act="new-passo"]'));
    else if (a === "del-passo") {
      const pid = e.target.closest("[data-passo]").dataset.passo;
      const item = passosOf(milestones[id]).find((x) => x.id === pid);
      if (item && window.confirm(`Tirar "${item.t}" desta etapa?`)) savePassos(id, passosOf(milestones[id]).filter((x) => x.id !== pid));
    }
  });
  rmList.addEventListener("change", (e) => {
    const row = e.target.closest(".ms[data-id]");
    if (!row || !milestones[row.dataset.id]) return;
    const id = row.dataset.id;
    if (e.target.dataset.act === "check") {
      const pid = e.target.closest("[data-passo]").dataset.passo;
      savePassos(id, passosOf(milestones[id]).map((x) => (x.id === pid ? { ...x, feito: e.target.checked } : x)));
    } else if (e.target.dataset.act === "meta-check") {
      write({ milestones: { [id]: { ...milestones[id], status: e.target.checked ? "feito" : "aberto", atualizado: Date.now() } } });
    }
  });
  /* ── arrastar itens entre posições e semanas ──────────────
     Pela alça ⋮⋮ (funciona com dedo e mouse). Soltar sobre um item põe
     antes/depois dele, no mesmo grupo; soltar sobre a barra de outra
     semana põe no fim dela, num grupo "Veio da <semana>". Semana
     fechada abre sozinha quando o item para em cima dela. */
  let rmDrag = null;
  function clearDropMarks() {
    rmList.querySelectorAll(".drop-before, .drop-after, .drop-into").forEach((el) => el.classList.remove("drop-before", "drop-after", "drop-into"));
  }
  function dragFrame() {
    if (!rmDrag) return;
    const { y } = rmDrag;
    const edge = 90;
    if (y < edge) window.scrollBy(0, -Math.ceil((edge - y) / 6));
    else if (y > window.innerHeight - edge) window.scrollBy(0, Math.ceil((y - (window.innerHeight - edge)) / 6));
    findDropTarget();
    rmDrag.raf = requestAnimationFrame(dragFrame);
  }
  function findDropTarget() {
    const d = rmDrag;
    d.ghost.style.transform = `translate(${d.x - d.offX}px, ${d.y - d.offY}px)`;
    const el = document.elementFromPoint(d.x, d.y);
    clearDropMarks();
    d.target = null;
    if (!el || !rmList.contains(el)) { clearTimeout(d.openTimer); d.hoverMs = null; return; }
    const row = el.closest("[data-passo]");
    const ms = el.closest(".ms[data-id]");
    if (row && row !== d.row && ms) {
      const r = row.getBoundingClientRect();
      const before = d.y < r.top + r.height / 2;
      row.classList.add(before ? "drop-before" : "drop-after");
      d.target = { ms: ms.dataset.id, passo: row.dataset.passo, before };
    } else if (ms && !row) {
      ms.classList.add("drop-into");
      d.target = { ms: ms.dataset.id };
      // semana fechada: abre se o item ficar parado em cima
      if (!ms.classList.contains("is-open") && d.hoverMs !== ms.dataset.id) {
        d.hoverMs = ms.dataset.id;
        clearTimeout(d.openTimer);
        d.openTimer = setTimeout(() => {
          if (!rmDrag || rmDrag.hoverMs !== ms.dataset.id) return;
          ms.classList.add("is-open");
          msOpen.add(ms.dataset.id); msClosed.delete(ms.dataset.id); saveMsOpen();
        }, 550);
      }
      return;
    }
    if (!ms || ms.dataset.id !== d.hoverMs) { clearTimeout(d.openTimer); d.hoverMs = null; }
  }
  function endDrag(apply) {
    const d = rmDrag;
    if (!d) return;
    cancelAnimationFrame(d.raf);
    clearTimeout(d.openTimer);
    d.ghost.remove();
    d.row.classList.remove("is-dragging");
    document.body.classList.remove("is-dragging");
    clearDropMarks();
    rmDrag = null;
    if (apply && d.target) movePasso(d.fromMs, d.passo, d.target);
    else if (renderDeferred) { renderDeferred = false; renderAll(); }
  }
  async function movePasso(fromId, pid, target) {
    const from = milestones[fromId], to = milestones[target.ms];
    if (!from || !to) return;
    const item = passosOf(from).find((x) => x.id === pid);
    if (!item) return;
    const same = fromId === target.ms;
    const srcList = passosOf(from).filter((x) => x.id !== pid);
    const dstList = same ? srcList : passosOf(to).slice();
    let moved = { ...item };
    let at = dstList.length;
    if (target.passo) {
      const i = dstList.findIndex((x) => x.id === target.passo);
      if (i >= 0) {
        at = target.before ? i : i + 1;
        moved.g = dstList[i].g;
      }
    } else if (!same) {
      moved.g = `Veio da ${from.titulo}`;
    }
    dstList.splice(at, 0, moved);
    const changes = { [target.ms]: { ...to, passos: dstList, status: statusFor(dstList, to.status), atualizado: Date.now() } };
    if (!same) changes[fromId] = { ...from, passos: srcList, status: statusFor(srcList, from.status), atualizado: Date.now() };
    await write({ milestones: changes });
    if (!same) showToast(`Movido pra ${to.titulo}.`);
  }
  rmList.addEventListener("pointerdown", (e) => {
    const h = e.target.closest("[data-drag]");
    if (!h || rmDrag) return;
    const row = h.closest("[data-passo]");
    const ms = row && row.closest(".ms[data-id]");
    if (!ms) return;
    e.preventDefault();
    const r = row.getBoundingClientRect();
    const ghost = row.cloneNode(true);
    ghost.classList.add("drag-ghost");
    ghost.style.width = `${r.width}px`;
    ghost.style.left = "0px";
    ghost.style.top = "0px";
    document.body.appendChild(ghost);
    row.classList.add("is-dragging");
    document.body.classList.add("is-dragging");
    rmDrag = { fromMs: ms.dataset.id, passo: row.dataset.passo, row, ghost, x: e.clientX, y: e.clientY, offX: e.clientX - r.left, offY: e.clientY - r.top, target: null };
    try { h.setPointerCapture(e.pointerId); } catch (err) {}
    rmDrag.raf = requestAnimationFrame(dragFrame);
  });
  window.addEventListener("pointermove", (e) => {
    if (!rmDrag) return;
    e.preventDefault();
    rmDrag.x = e.clientX;
    rmDrag.y = e.clientY;
  }, { passive: false });
  window.addEventListener("pointerup", () => endDrag(true));
  window.addEventListener("pointercancel", () => endDrag(false));

  rmList.addEventListener("keydown", (e) => {
    const row = e.target.closest(".ms[data-id]");
    if (!row) return;
    if (e.key === "Enter" && e.target.dataset.act === "new-passo") addPasso(row.dataset.id, e.target);
    else if ((e.key === "Enter" || e.key === " ") && e.target.dataset.act === "toggle") { e.preventDefault(); e.target.click(); }
  });

  async function addMilestone() {
    const nome = document.getElementById("m-titulo");
    const data = document.getElementById("m-data");
    if (!nome.value.trim()) { nome.focus(); showToast("Escreva o nome do marco."); return; }
    const ordem = Object.values(milestones).reduce((mx, m) => Math.max(mx, m.ordem || 0), 0) + 1;
    await write({ milestones: { [newId("ms")]: { titulo: nome.value.trim(), data: data.value, status: "aberto", obs: "", ordem } } });
    nome.value = "";
    data.value = "";
    showToast("Marco adicionado.");
  }
  document.getElementById("m-add").addEventListener("click", addMilestone);
  document.getElementById("m-titulo").addEventListener("keydown", (e) => { if (e.key === "Enter") addMilestone(); });

  function openMilestone(id) {
    const m = milestones[id];
    if (!m) return;
    activeMsId = id;
    document.getElementById("ms-title").textContent = m.titulo;
    document.getElementById("ms-sub").textContent = m.inicio && m.data ? `${shortBr(m.inicio)} → ${shortBr(m.data)}` : m.data ? `${formatBr(m.data)} · ${countdown(m.data)}` : "sem prazo";
    document.getElementById("ms-nome").value = m.titulo;
    document.getElementById("ms-data").value = m.data || "";
    document.getElementById("ms-inicio").value = m.inicio || "";
    document.getElementById("ms-status").value = m.status || "aberto";
    document.getElementById("ms-obs").value = m.obs || "";
    openPanel(msPanel);
  }
  document.getElementById("ms-save").addEventListener("click", async () => {
    const id = activeMsId;
    if (!id || !milestones[id]) return;
    const titulo = document.getElementById("ms-nome").value.trim() || milestones[id].titulo;
    await write({ milestones: { [id]: {
      ...milestones[id],
      titulo,
      data: document.getElementById("ms-data").value,
      inicio: document.getElementById("ms-inicio").value,
      status: passosOf(milestones[id]).length ? statusFor(passosOf(milestones[id])) : document.getElementById("ms-status").value,
      obs: document.getElementById("ms-obs").value.trim(),
      atualizado: Date.now(),
    } } });
    showToast("Marco salvo.");
    closePanels();
  });
  document.getElementById("ms-delete").addEventListener("click", async () => {
    const id = activeMsId;
    if (!id || !window.confirm("Apagar esse marco do road map?")) return;
    // marcos da base precisam do { deleted: true } pra não voltarem
    await write({ milestones: { [id]: SEED_MILESTONES[id] ? { deleted: true } : null } });
    showToast("Marco apagado.");
    closePanels();
  });

  /* ══ TO-DO POR FAIXA ═══════════════════════════════════ */
  const todoList = document.getElementById("todo-list");

  function saveOpen() {
    try { localStorage.setItem(OPEN_KEY, JSON.stringify([...openGroups])); } catch (err) {}
  }

  function renderTodo() {
    const list = albumOrder();
    if (!list.length) {
      todoList.innerHTML = `<div class="empty">Sem faixas ainda. Adicione na aba Demos e o to-do de cada uma aparece aqui.</div>`;
      return;
    }
    todoList.innerHTML = list.map(([id, t], i) => {
      const todos = todosOf(t);
      const done = todos.filter((x) => x.feito).length;
      const shown = todoFilter === "abertos" ? todos.filter((x) => !x.feito) : todos;
      const pct = todos.length ? Math.round((done / todos.length) * 100) : 0;
      const open = openGroups.has(id);
      return `<section class="tgroup${open ? " is-open" : ""}" data-id="${esc(id)}">
        <div class="tgroup-bar" data-act="toggle" role="button" tabindex="0" aria-expanded="${open}">
          <span class="chevron" aria-hidden="true">▾</span>
          <span class="tgroup-name">${i + 1}. ${esc(t.titulo)}</span>
          <span class="stage" style="--st:${stageVar(t.etapa)}">${esc(STAGE_NAME[t.etapa] || "Demo")}</span>
          <span class="tgroup-count">${done}/${todos.length}</span>
        </div>
        <div class="tgroup-progress"><span style="width:${pct}%"></span></div>
        <div class="tgroup-body">
          <div class="tgroup-head">
            <select class="stage-select" data-act="stage" style="--st:${stageVar(t.etapa)}" aria-label="Etapa">
              ${STAGES.map((s) => `<option value="${s.id}" ${s.id === (t.etapa || "demo") ? "selected" : ""}>${esc(s.nome)}</option>`).join("")}
            </select>
            ${srcOf(id) || (t.audio && t.audio.local) ? `<button class="mini" type="button" data-act="play">${player.id === id && !audio.paused ? "❚❚ pausar" : "▶\uFE0E ouvir"}</button>` : ""}
          </div>
          ${shown.map((x) => `<div class="todo${x.feito ? " is-done" : ""}" data-todo="${esc(x.id)}">
            <input type="checkbox" data-act="check" ${x.feito ? "checked" : ""} aria-label="Feito" />
            <input class="todo-text" type="text" data-act="edit" value="${esc(x.t)}" aria-label="Tarefa" />
            <button class="mini when-btn${x.dia ? " has-date" : ""}" type="button" data-act="edit-task" title="Escolher dia e horário">${x.dia ? esc(whenLabel(x)) : "+ dia"}</button>
            <button class="mini danger" type="button" data-act="del" aria-label="Apagar tarefa">×</button>
          </div>`).join("")}
          ${!shown.length ? `<div class="hint">${todos.length ? "Tudo feito por aqui ✓" : "Nada no to-do dessa faixa."}</div>` : ""}
          <div class="todo-add">
            <input type="text" data-act="new" placeholder="Nova tarefa pra essa faixa" autocomplete="off" aria-label="Nova tarefa" />
            <button class="btn btn-primary btn-small" type="button" data-act="add">+</button>
          </div>
          <textarea class="notes-field" data-act="notes" rows="2" placeholder="Notas da faixa (tom, BPM, quem toca, referências...)">${esc(t.notas || "")}</textarea>
          <div class="tgroup-foot">
            ${todos.length ? "" : `<button class="link-btn" type="button" data-act="template">+ usar checklist padrão</button>`}
            ${todoFilter === "abertos" && done ? `<span class="hint" style="margin:0">${done} feita${done === 1 ? "" : "s"} escondida${done === 1 ? "" : "s"}</span>` : ""}
          </div>
        </div>
      </section>`;
    }).join("");
  }

  function scrollToGroup(id) {
    const el = todoList.querySelector(`[data-id="${CSS.escape(id)}"]`);
    if (el) setTimeout(() => el.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
  }

  function addTodo(id, input) {
    const text = input.value.trim();
    if (!text || !tracks[id]) { input.focus(); return; }
    input.value = "";
    input.blur();
    saveTrack(id, { todos: [...todosOf(tracks[id]), { id: newId("t"), t: text, feito: false }] });
    setTimeout(() => {
      const again = todoList.querySelector(`[data-id="${CSS.escape(id)}"] [data-act="new"]`);
      if (again) again.focus();
    }, 30);
  }

  todoList.addEventListener("click", (e) => {
    const g = e.target.closest(".tgroup");
    const act = e.target.closest("[data-act]");
    if (!g || !act) return;
    const id = g.dataset.id;
    const a = act.dataset.act;
    if (a === "toggle") {
      if (openGroups.has(id)) openGroups.delete(id); else openGroups.add(id);
      saveOpen();
      g.classList.toggle("is-open");
      act.setAttribute("aria-expanded", g.classList.contains("is-open"));
    } else if (a === "add") addTodo(id, g.querySelector('[data-act="new"]'));
    else if (a === "del") {
      const tid = e.target.closest("[data-todo]").dataset.todo;
      saveTrack(id, { todos: todosOf(tracks[id]).filter((x) => x.id !== tid) });
    } else if (a === "template") {
      saveTrack(id, { todos: TODO_TEMPLATE.map((t) => ({ id: newId("t"), t, feito: false })) }, "Checklist padrão adicionado.");
    } else if (a === "play") togglePlay(id);
    else if (a === "edit-task") openTask("tr", id, e.target.closest("[data-todo]").dataset.todo);
  });
  todoList.addEventListener("keydown", (e) => {
    const g = e.target.closest(".tgroup");
    if (!g) return;
    if (e.key === "Enter" && e.target.dataset.act === "new") addTodo(g.dataset.id, e.target);
    else if (e.key === "Enter" && e.target.dataset.act === "edit") e.target.blur();
    else if ((e.key === "Enter" || e.key === " ") && e.target.dataset.act === "toggle") { e.preventDefault(); e.target.click(); }
  });
  todoList.addEventListener("change", (e) => {
    const g = e.target.closest(".tgroup");
    if (!g || !tracks[g.dataset.id]) return;
    const id = g.dataset.id;
    const a = e.target.dataset.act;
    if (a === "check") {
      const tid = e.target.closest("[data-todo]").dataset.todo;
      saveTrack(id, { todos: todosOf(tracks[id]).map((x) => (x.id === tid ? { ...x, feito: e.target.checked } : x)) });
    } else if (a === "edit") {
      const tid = e.target.closest("[data-todo]").dataset.todo;
      const v = e.target.value.trim();
      if (!v) { e.target.value = (todosOf(tracks[id]).find((x) => x.id === tid) || {}).t || ""; return; }
      saveTrack(id, { todos: todosOf(tracks[id]).map((x) => (x.id === tid ? { ...x, t: v } : x)) });
    } else if (a === "stage") {
      saveTrack(id, { etapa: e.target.value }, `Etapa: ${STAGE_NAME[e.target.value]}.`);
    } else if (a === "notes") {
      saveTrack(id, { notas: e.target.value.trim() });
    }
  });

  document.querySelectorAll("[data-filter]").forEach((b) => b.addEventListener("click", () => {
    todoFilter = b.dataset.filter;
    document.querySelectorAll("[data-filter]").forEach((x) => x.classList.toggle("is-on", x === b));
    renderTodo();
  }));

  /* ══ REPERTÓRIO ════════════════════════════════════════ */
  const repList = document.getElementById("rep-list");
  let repOpen = new Set();
  try { repOpen = new Set(JSON.parse(localStorage.getItem(REP_OPEN_KEY) || "[]")); } catch (err) {}
  function saveRepOpen() {
    try { localStorage.setItem(REP_OPEN_KEY, JSON.stringify([...repOpen])); } catch (err) {}
  }
  function repOrder() {
    return Object.entries(rep).sort(([, a], [, b]) => (a.ordem || 0) - (b.ordem || 0));
  }
  function faltaOf(r) { return Array.isArray(r.falta) ? r.falta : []; }
  async function saveRep(id, patch, okMsg) {
    if (!rep[id]) return;
    await write({ rep: { [id]: { ...rep[id], ...patch, atualizado: Date.now() } } });
    if (okMsg) showToast(okMsg);
  }

  function renderRep() {
    const list = repOrder();
    const totalAbertos = list.reduce((n, [, r]) => n + faltaOf(r).filter((x) => !x.feito).length, 0);
    document.getElementById("rep-sub").textContent = `${list.length} músicas · ${totalAbertos} pendência${totalAbertos === 1 ? "" : "s"}`;
    repList.innerHTML = list.map(([id, r], i) => {
      const falta = faltaOf(r);
      const abertos = falta.filter((x) => !x.feito).length;
      const done = falta.length - abertos;
      const open = repOpen.has(id);
      const pct = falta.length ? Math.round((done / falta.length) * 100) : 0;
      const resumo = falta.length ? (abertos ? `falta ${abertos}` : "tudo certo ✓") : (r.notas ? "com anotações" : "");
      return `<section class="tgroup rep${open ? " is-open" : ""}" data-id="${esc(id)}">
        <div class="tgroup-bar" data-act="toggle" role="button" tabindex="0" aria-expanded="${open}">
          <span class="chevron" aria-hidden="true">▾</span>
          <span class="drag-handle" data-act="drag" data-sort-handle aria-label="Arrastar" title="Arrastar pra mudar a ordem">⋮⋮</span>
          <span class="rep-num">${i + 1}</span>
          <span class="tgroup-name">${esc(r.titulo)}</span>
          <span class="tgroup-count${falta.length && !abertos ? " is-full" : ""}">${esc(resumo)}</span>
        </div>
        <div class="tgroup-progress"><span style="width:${pct}%"></span></div>
        <div class="tgroup-body">
          <div class="ms-group">O que falta pra finalizar</div>
          ${falta.map((x) => `<div class="todo${x.feito ? " is-done" : ""}" data-item="${esc(x.id)}">
            <input type="checkbox" data-act="check" ${x.feito ? "checked" : ""} aria-label="Feito" />
            <input class="todo-text" type="text" data-act="edit" value="${esc(x.t)}" aria-label="Item" />
            <button class="mini danger" type="button" data-act="del" aria-label="Apagar item">×</button>
          </div>`).join("") || `<div class="hint" style="margin:4px 0">Nada anotado ainda.</div>`}
          <div class="todo-add">
            <input type="text" data-act="new" placeholder="Ex.: regravar voz do refrão, mandar pra mix…" autocomplete="off" aria-label="Novo item" />
            <button class="btn btn-primary btn-small" type="button" data-act="add">+</button>
          </div>
          <div class="ms-group">Anotações</div>
          <textarea class="notes-field" data-act="notas" rows="3" placeholder="Tom, BPM, quem toca, referências, ideias…">${esc(r.notas || "")}</textarea>
          <div class="tgroup-foot">
            <button class="link-btn" type="button" data-act="rename">renomear</button>
            <span>
              <button class="mini" type="button" data-act="up" ${i === 0 ? "disabled" : ""} aria-label="Subir">↑</button>
              <button class="mini" type="button" data-act="down" ${i === list.length - 1 ? "disabled" : ""} aria-label="Descer">↓</button>
              <button class="mini danger" type="button" data-act="remove" aria-label="Tirar do repertório">tirar</button>
            </span>
          </div>
        </div>
      </section>`;
    }).join("") || `<div class="empty">Nenhuma música no repertório.</div>`;
  }

  function addRepItem(id, input) {
    const t = input.value.trim();
    if (!t || !rep[id]) { input.focus(); return; }
    input.value = "";
    input.blur();
    saveRep(id, { falta: [...faltaOf(rep[id]), { id: newId("f"), t, feito: false }] });
    setTimeout(() => {
      const again = repList.querySelector(`[data-id="${CSS.escape(id)}"] [data-act="new"]`);
      if (again) again.focus();
    }, 30);
  }
  async function moveRep(id, dir) {
    const ids = repOrder().map(([rid]) => rid);
    const i = ids.indexOf(id), j = i + dir;
    if (i < 0 || j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j], ids[i]];
    const changes = {};
    ids.forEach((rid, k) => { if ((rep[rid].ordem || 0) !== k + 1) changes[rid] = { ...rep[rid], ordem: k + 1, atualizado: Date.now() }; });
    await write({ rep: changes });
  }

  makeSortable(repList, ".rep[data-id]", (ids) => {
    const changes = {};
    ids.forEach((rid, k) => { if (rep[rid] && (rep[rid].ordem || 0) !== k + 1) changes[rid] = { ...rep[rid], ordem: k + 1, atualizado: Date.now() }; });
    if (Object.keys(changes).length) write({ rep: changes });
  });

  repList.addEventListener("click", (e) => {
    const g = e.target.closest(".rep[data-id]");
    const act = e.target.closest("[data-act]");
    if (!g || !act) return;
    const id = g.dataset.id;
    const a = act.dataset.act;
    if (a === "toggle") {
      if (repOpen.has(id)) repOpen.delete(id); else repOpen.add(id);
      saveRepOpen();
      g.classList.toggle("is-open");
      act.setAttribute("aria-expanded", g.classList.contains("is-open"));
    } else if (a === "add") addRepItem(id, g.querySelector('[data-act="new"]'));
    else if (a === "del") {
      const iid = e.target.closest("[data-item]").dataset.item;
      saveRep(id, { falta: faltaOf(rep[id]).filter((x) => x.id !== iid) });
    } else if (a === "up") moveRep(id, -1);
    else if (a === "down") moveRep(id, 1);
    else if (a === "rename") {
      const nome = window.prompt("Nome da música", rep[id].titulo);
      if (nome && nome.trim()) saveRep(id, { titulo: nome.trim() });
    } else if (a === "remove") {
      if (!window.confirm(`Tirar "${rep[id].titulo}" do repertório? As anotações dela somem.`)) return;
      write({ rep: { [id]: SEED_REP[id] ? { deleted: true } : null } }).then(() => showToast("Tirada do repertório."));
    }
  });
  repList.addEventListener("keydown", (e) => {
    const g = e.target.closest(".rep[data-id]");
    if (!g) return;
    if (e.key === "Enter" && e.target.dataset.act === "new") addRepItem(g.dataset.id, e.target);
    else if (e.key === "Enter" && e.target.dataset.act === "edit") e.target.blur();
    else if ((e.key === "Enter" || e.key === " ") && e.target.dataset.act === "toggle") { e.preventDefault(); e.target.click(); }
  });
  repList.addEventListener("change", (e) => {
    const g = e.target.closest(".rep[data-id]");
    if (!g || !rep[g.dataset.id]) return;
    const id = g.dataset.id;
    const a = e.target.dataset.act;
    if (a === "check") {
      const iid = e.target.closest("[data-item]").dataset.item;
      saveRep(id, { falta: faltaOf(rep[id]).map((x) => (x.id === iid ? { ...x, feito: e.target.checked } : x)) });
    } else if (a === "edit") {
      const iid = e.target.closest("[data-item]").dataset.item;
      const v = e.target.value.trim();
      if (!v) { e.target.value = (faltaOf(rep[id]).find((x) => x.id === iid) || {}).t || ""; return; }
      saveRep(id, { falta: faltaOf(rep[id]).map((x) => (x.id === iid ? { ...x, t: v } : x)) });
    } else if (a === "notas") {
      saveRep(id, { notas: e.target.value.trim() });
    }
  });
  async function addRepSong() {
    const input = document.getElementById("rep-new");
    const titulo = input.value.trim();
    if (!titulo) { input.focus(); return; }
    const ordem = Object.values(rep).reduce((mx, r) => Math.max(mx, r.ordem || 0), 0) + 1;
    input.value = "";
    await write({ rep: { [newId("rep")]: { titulo, ordem, falta: [], notas: "", atualizado: Date.now() } } });
    showToast("Música adicionada ao repertório.");
  }
  document.getElementById("rep-add").addEventListener("click", addRepSong);
  document.getElementById("rep-new").addEventListener("keydown", (e) => { if (e.key === "Enter") addRepSong(); });

  /* ── login ─────────────────────────────────────────────── */
  const loginGate = document.getElementById("login-gate");
  const loginForm = document.getElementById("login-form");
  const loginPassword = document.getElementById("login-password");
  const loginError = document.getElementById("login-error");

  function isUnlocked() {
    try { return localStorage.getItem(UNLOCK_KEY) === "1"; } catch (err) { return false; }
  }

  let started = false;
  function startApp() {
    if (started) return;
    started = true;
    loadLocal();
    renderAll();
    connectFirebase();
    setTimeout(() => { if (!cloudReady) goLocal("timeout"); }, 15000);
  }

  loginForm.addEventListener("submit", (e) => {
    e.preventDefault();
    if (loginPassword.value.toLowerCase().replace(/\s+/g, "") === APP_PASSWORD) {
      try { localStorage.setItem(UNLOCK_KEY, "1"); } catch (err) {}
      loginGate.hidden = true;
      startApp();
    } else {
      loginError.hidden = false;
      loginPassword.value = "";
      loginPassword.focus();
    }
  });

  document.getElementById("logout-btn").addEventListener("click", () => {
    try { localStorage.removeItem(UNLOCK_KEY); } catch (err) {}
    location.reload();
  });

  /* ── toast ─────────────────────────────────────────────── */
  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById("toast");
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (el.hidden = true), 3200);
  }

  /* ── início ────────────────────────────────────────────── */
  const hashTab = location.hash.replace("#", "");
  setTab(["demos", "calendario", "roadmap", "todo", "repertorio"].includes(hashTab) ? hashTab : "");
  if (isUnlocked()) startApp();
  else {
    loginGate.hidden = false;
    setTimeout(() => loginPassword.focus(), 50);
  }

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => navigator.serviceWorker.register("sw-belaciavatta.js").catch(() => {}));
  }
})();
