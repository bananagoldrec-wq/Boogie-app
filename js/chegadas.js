/* Chegadas · os DJs que eu recebo no Rio — lógica do app.
   Visual no estilo dos apps nativos da Apple (título grande, listas
   agrupadas, abas embaixo, folhas que sobem). Mesma base dos apps da Bela
   Ciavatta e da Banana Gold: grava na hora no aparelho e sincroniza pelo
   Firestore quando dá. Os registros moram na coleção pato_settings (veja
   HOST_COLLECTION) como "ch__<tipo>__<id>":
   - guests: quem vem (viagem, hospedagem, contato, checklist, notas);
   - gigs:   as datas de cada um no Rio (casa, dia, cachê, status);
   - config: o nome que assina as mensagens.
   Quem já vem no app (SEED_GUESTS / SEED_GIGS) é a base; o que for
   editado vira um doc com o mesmo id por cima, e tirar da lista grava
   { deleted: true } pra ele não voltar. */

(() => {
  "use strict";

  /* BUILD tem que ser igual ao data-build do chegadas.html: suba os dois
     juntos com o ?v=. Se o HTML velho carregar o JS novo (cache),
     recarrega uma vez em vez de travar. */
  const BUILD = "5";
  if (document.documentElement.dataset.build !== BUILD) {
    const tried = (() => { try { return sessionStorage.getItem("ch_build_reload") === BUILD; } catch (err) { return false; } })();
    if (!tried) {
      try { sessionStorage.setItem("ch_build_reload", BUILD); } catch (err) {}
      fetch(location.href, { cache: "reload" }).catch(() => {}).finally(() => location.reload());
      return;
    }
  }

  /* Mesmo projeto Firebase dos outros apps. */
  const firebaseConfig = {
    apiKey: "AIzaSyBq_x9Mfyv0aT-wblKcbWScUGn1htCg_3g",
    authDomain: "frisson-agenda.firebaseapp.com",
    projectId: "frisson-agenda",
    storageBucket: "frisson-agenda.firebasestorage.app",
    messagingSenderId: "28732138318",
    appId: "1:28732138318:web:67e28575aa1040770f741f",
  };

  // Trava simples: segura visitante casual, não é segurança de verdade.
  const APP_PASSWORD = "chegadas";
  const UNLOCK_KEY = "ch_unlocked_v1";
  const LOCAL_KEY = "ch_local_v1";

  const MONTH_NAMES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
  const MONTH_SHORT = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
  const WEEKDAY_SHORT = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
  const MONTH_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const WEEKDAY_EN = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

  /* uma cor por pessoa (as cores de sistema da Apple) */
  const COLORS = ["#ff9500", "#30b0c7", "#af52de", "#ff2d55", "#5856d6", "#34c759", "#ffcc00", "#a2845e"];

  const GIG_STATUS = [
    { id: "sondando", nome: "Sondando" },
    { id: "proposta", nome: "Proposta" },
    { id: "fechado", nome: "Fechado" },
    { id: "tocou", nome: "Tocou" },
    { id: "caiu", nome: "Caiu" },
  ];
  const GIG_STATUS_NAME = Object.fromEntries(GIG_STATUS.map((s) => [s.id, s.nome]));
  const isClosed = (gig) => gig.status === "fechado" || gig.status === "tocou";
  const isTalking = (gig) => gig.status === "sondando" || gig.status === "proposta";

  /* checklist que toda ficha nova já traz */
  const CHECK_TEMPLATE = [
    "Datas de chegada e partida",
    "Passagem comprada",
    "Hospedagem combinada",
    "Transfer do aeroporto",
    "Press kit (fotos + bio)",
    "Rider técnico",
    "Datas fechadas com as casas",
    "Divulgação / posts",
    "Pagamentos acertados",
    "Chip / eSIM e seguro viagem",
  ];
  const makeChecklist = () => CHECK_TEMPLATE.map((t, i) => ({ id: `c${i + 1}`, t, feito: false }));

  const GUEST_FIELDS = {
    nome: "", quem: "", origem: "", cidade: "", previsao: "", pessoas: "",
    chegadaData: "", chegadaHora: "", chegadaVoo: "",
    partidaData: "", partidaHora: "", partidaVoo: "",
    confirmado: false, hospedagem: "", transfer: "",
    whatsapp: "", instagram: "", email: "", link: "", bio: "", notas: "",
  };

  /* Quem já vem no app. Datas combinadas no WhatsApp (25/11 e 02/12/2026),
     ainda sem passagem: ficam "previstas" até marcar "datas confirmadas"
     na ficha. Telefone não entra aqui (o site é público): vai na ficha. */
  const SEED_GUESTS = {
    jupi: {
      nome: "Juuuupi", quem: "Zoja e Mila · coletivo Juuuupi", origem: "Eslovênia", pessoas: "2",
      previsao: "última semana de fev, ~19 a 27/02",
      chegadaData: "2027-02-19", partidaData: "2027-02-27",
      hospedagem: "my place (lá em casa)",
      notas: "Vêm da Bahia — passagem pro Rio ainda não comprada.\n25/11 · Zoja: ainda vão comprar a passagem da Bahia pro Rio; devem vir na última semana de fevereiro, por volta de 19 a 27.\n25/11 · perguntei no grupo (JUUUUUPI + Brasil) se dá pra marcar uma gig dia 20/02.\nMila agradeceu o convite pra ficar lá em casa.",
      feitos: ["c3"], cor: COLORS[0], ordem: 1,
    },
    pitai: {
      nome: "Pitaya Sound System", quem: "Guido e a galera", origem: "",
      previsao: "28/01 → 21/02, mais ou menos",
      chegadaData: "2027-01-28", partidaData: "2027-02-21",
      notas: "25/11 · Guido: \"28/01 → 21/02, kind of\" (datas aproximadas).",
      cor: COLORS[1], ordem: 2,
    },
    antonio: {
      nome: "Antônio Castro", quem: "C4STRO · amigo de Portugal", origem: "Portugal", pessoas: "1",
      previsao: "30/12 → 17/01",
      chegadaData: "2026-12-30", partidaData: "2027-01-17",
      notas: "Ainda não fechou nenhuma gig — pediu contatos no Rio pra começar a mandar.\nEle mesmo já pediu à Vicky, do Arquivo.\n02/12 · mandou as datas: 30/12 → 17/01.",
      cor: COLORS[2], ordem: 3,
    },
  };
  Object.entries(SEED_GUESTS).forEach(([id, { feitos = [], ...g }]) => {
    const checklist = makeChecklist().map((c) => ({ ...c, feito: feitos.includes(c.id) }));
    SEED_GUESTS[id] = { ...GUEST_FIELDS, checklist, ...g };
  });

  /* datas que já estão em conversa */
  const SEED_GIGS = {
    "jupi-20fev": {
      guestId: "jupi", data: "2027-02-20", status: "sondando",
      obs: "25/11 · perguntei no grupo se dá pra marcar uma gig nesse dia.",
    },
    "antonio-arquivo": {
      guestId: "antonio", casa: "Arquivo", contato: "Vicky", status: "sondando",
      obs: "O próprio Antônio já pediu à Vicky.",
    },
  };
  const isSeedGig = (id) => Object.prototype.hasOwnProperty.call(SEED_GIGS, id);

  /* ── casas: onde dá pra marcar a galera ─────────────────────
     As que o Beno já tem nos apps de gigs (app de shows, Frisson, Pato)
     e as que ele citou. Contato e WhatsApp vêm ao vivo do app de shows
     (beno_contatos), casando pelo nome da casa — assim o número não
     fica no código e, se mudar lá, muda aqui também. */
  const VENUE_FIELDS = { nome: "", bairro: "", som: "", noites: "", contato: "", whatsapp: "", instagram: "", notas: "", app: "" };
  const SEED_VENUES = {
    arquivo: { nome: "Arquivo", contato: "Vicky", notas: "O Antônio já falou com a Vicky." },
    "bar-escuta": { nome: "Bar Escuta" },
    calma: { nome: "Calma", contato: "Renata" },
    "destilaria-maravilha": { nome: "Destilaria Maravilha", contato: "Caio Bucker" },
    frisson: { nome: "Frisson", app: "frisson.html", notas: "A agenda fica no app do Frisson." },
    "helena-horto": { nome: "Helena Horto", bairro: "Horto" },
    macuna: { nome: "Macuna", contato: "Marco Antonio" },
    "pato-com-laranja": { nome: "Pato com Laranja", bairro: "Leblon · São Conrado · Barra", app: "pato.html", notas: "A agenda das unidades fica no app do Pato." },
    quartinho: { nome: "Quartinho", contato: "Bernardo Campos" },
    trauma: { nome: "Trauma" },
  };
  const isSeedVenue = (id) => Object.prototype.hasOwnProperty.call(SEED_VENUES, id);
  const APP_NAMES = { "frisson.html": "Frisson", "pato.html": "Pato" };

  /* bandeira pelo nome do país (sem acento, minúsculo) */
  const FLAGS = {
    eslovenia: "🇸🇮", slovenia: "🇸🇮", portugal: "🇵🇹", brasil: "🇧🇷", brazil: "🇧🇷", argentina: "🇦🇷",
    uruguai: "🇺🇾", chile: "🇨🇱", colombia: "🇨🇴", mexico: "🇲🇽", peru: "🇵🇪", "estados unidos": "🇺🇸",
    eua: "🇺🇸", canada: "🇨🇦", "reino unido": "🇬🇧", inglaterra: "🇬🇧", escocia: "🇬🇧", irlanda: "🇮🇪",
    franca: "🇫🇷", espanha: "🇪🇸", italia: "🇮🇹", alemanha: "🇩🇪", holanda: "🇳🇱", "paises baixos": "🇳🇱",
    belgica: "🇧🇪", suica: "🇨🇭", austria: "🇦🇹", croacia: "🇭🇷", servia: "🇷🇸", hungria: "🇭🇺",
    polonia: "🇵🇱", tchequia: "🇨🇿", "republica tcheca": "🇨🇿", grecia: "🇬🇷", suecia: "🇸🇪", noruega: "🇳🇴",
    dinamarca: "🇩🇰", finlandia: "🇫🇮", japao: "🇯🇵", "coreia do sul": "🇰🇷", australia: "🇦🇺",
    "africa do sul": "🇿🇦", nigeria: "🇳🇬", gana: "🇬🇭", angola: "🇦🇴", mocambique: "🇲🇿", "cabo verde": "🇨🇻",
    israel: "🇮🇱", turquia: "🇹🇷", georgia: "🇬🇪", ucrania: "🇺🇦", bosnia: "🇧🇦", macedonia: "🇲🇰",
    eslovaquia: "🇸🇰", romenia: "🇷🇴", bulgaria: "🇧🇬", cuba: "🇨🇺", jamaica: "🇯🇲", venezuela: "🇻🇪",
  };
  const COUNTRY_LIST = [
    "Eslovênia", "Portugal", "Croácia", "Sérvia", "Áustria", "Alemanha", "Holanda", "Bélgica", "França", "Espanha",
    "Itália", "Suíça", "Reino Unido", "Irlanda", "Polônia", "Hungria", "Tchéquia", "Grécia", "Suécia", "Dinamarca",
    "Estados Unidos", "Canadá", "México", "Argentina", "Uruguai", "Chile", "Colômbia", "Peru", "Japão",
    "Austrália", "África do Sul", "Nigéria", "Angola", "Cabo Verde", "Israel", "Turquia",
  ];
  const norm = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
  const flagOf = (pais) => FLAGS[norm(pais)] || "";

  const CHEV = '<svg class="chev" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>';

  /* ── estado ────────────────────────────────────────────── */
  let today = new Date();
  let todayKey = keyFromDate(today);
  let view = { year: today.getFullYear(), month: today.getMonth() + 1 };
  let viewChosen = false;
  const COLS = ["guests", "gigs", "venues", "config"];
  const emptyCols = () => ({ guests: {}, gigs: {}, venues: {}, config: {} });
  let stored = emptyCols();
  let pending = emptyCols();
  let guests = {};
  let gigs = {};
  let venues = {};
  let config = {};
  let currentTab = "chegadas";
  let activeGuestId = null;
  let activeGigId = null;
  let activeDayKey = null;
  let msgState = null;
  let venueState = null; // { id } de uma casa salva, ou { vkey } de uma que só existe no app de shows
  let offerGuestId = null;
  let benoExpanded = false;

  function rebuild() {
    const gs = {};
    Object.entries(SEED_GUESTS).forEach(([id, g]) => { gs[id] = { ...g, checklist: g.checklist.map((c) => ({ ...c })) }; });
    Object.entries(stored.guests).forEach(([id, g]) => {
      if (!g || g.deleted) { delete gs[id]; return; }
      gs[id] = { ...GUEST_FIELDS, ...(gs[id] || {}), ...g };
    });
    Object.entries(gs).forEach(([id, g]) => { g.id = id; if (!Array.isArray(g.checklist)) g.checklist = []; });
    guests = gs;
    const gg = {};
    Object.entries(SEED_GIGS).forEach(([id, g]) => { gg[id] = { ...g, id }; });
    Object.entries(stored.gigs).forEach(([id, g]) => {
      if (!g || g.deleted) delete gg[id];
      else gg[id] = { ...(gg[id] || {}), ...g, id };
    });
    gigs = gg;
    const vs = {};
    Object.entries(SEED_VENUES).forEach(([id, v]) => { vs[id] = { ...VENUE_FIELDS, ...v }; });
    Object.entries(stored.venues).forEach(([id, v]) => {
      if (!v || v.deleted) delete vs[id];
      else vs[id] = { ...VENUE_FIELDS, ...(vs[id] || {}), ...v };
    });
    Object.entries(vs).forEach(([id, v]) => { v.id = id; });
    venues = vs;
    config = stored.config.geral || {};
  }

  /* ── armazenamento: nuvem com reserva no aparelho ───────── */
  /* Sem coleções próprias: os dados moram em `pato_settings`, que as regras
     do projeto já liberam e o app do Pato só usa o doc "templates". Cada
     registro vira um doc "ch__<tipo>__<id>", então não encosta em nada do
     Pato nem da Bela (bc__) e não precisa mexer nas regras do Firebase. */
  const HOST_COLLECTION = "pato_settings";
  const DOC_PREFIX = "ch__";
  let db, hostCol = null, doc, onSnapshot, writeBatch;
  const docRef = (col, id) => doc(hostCol, `${DOC_PREFIX}${col}__${id}`);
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

  /* changes: { guests?: {id: doc|null}, gigs?: ..., config?: ... } — null
     apaga. Grava na hora no aparelho e manda pra nuvem num writeBatch só. */
  async function write(changes) {
    Object.entries(changes).forEach(([col, items]) => {
      Object.entries(items).forEach(([id, entry]) => {
        if (entry) stored[col][id] = entry;
        else delete stored[col][id];
        if (!cloudReady) pending[col][id] = entry;
      });
    });
    saveLocal();
    rebuild();
    renderAll();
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
      showToast("Salvo neste aparelho. Sobe pra nuvem quando a conexão voltar.");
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
    if (reason) console.warn("Chegadas em modo local:", reason);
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
      rebuild();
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

      const fbApp = appMod.initializeApp(firebaseConfig, "chegadas");
      const auth = authMod.getAuth(fbApp);
      db = fsMod.getFirestore(fbApp);
      hostCol = fsMod.collection(db, HOST_COLLECTION);

      authMod.signInAnonymously(auth).catch((err) => goLocal(err && err.code));
      let started = false;
      authMod.onAuthStateChanged(auth, (user) => {
        if (user && !started) {
          started = true;
          startSync();
          watchShowsApp(fsMod.collection);
        }
      });
    } catch (err) {
      goLocal("Firebase indisponível");
    }
  }

  /* ── app de shows (e app DJ): só leitura ────────────────────
     Os contatos e negociações do app do Beno moram em beno_contatos e
     beno_negociacoes, no mesmo projeto. Aqui só se lê — nada é gravado
     lá. Sem nuvem, vale a cópia que o app de shows deixou neste
     aparelho; o app DJ não tem nuvem, então entra só pela cópia local. */
  const showsCloud = { contacts: null, deals: null };
  let shows = { contacts: [], deals: [] };

  function readAppCopy(key) {
    try {
      const raw = JSON.parse(localStorage.getItem(key) || "null") || {};
      return { contacts: Object.values(raw.contacts || {}), deals: Object.values(raw.deals || {}) };
    } catch (err) {
      return { contacts: [], deals: [] };
    }
  }

  function rebuildShows() {
    const beno = readAppCopy("beno_negocia_data_v1");
    const dj = readAppCopy("dj_negocia_data_v1");
    const seen = new Set();
    const uniq = (arr, keyOf) => arr.filter((x) => {
      if (!x || typeof x !== "object") return false;
      const k = keyOf(x);
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
    shows = {
      contacts: uniq([...(showsCloud.contacts || beno.contacts), ...dj.contacts], (c) => `c|${norm(c.nome)}|${waDigits(c.whatsapp)}|${norm(c.casa)}`),
      deals: uniq([...(showsCloud.deals || beno.deals), ...dj.deals], (d) => `d|${d.id || ""}|${norm(d.casa)}|${d.dataAlvo || ""}`),
    };
  }

  function watchShowsApp(collection) {
    [["beno_contatos", "contacts"], ["beno_negociacoes", "deals"]].forEach(([name, slot]) => {
      onSnapshot(collection(db, name), (snap) => {
        const arr = [];
        snap.forEach((d) => arr.push({ ...d.data(), id: d.id }));
        showsCloud[slot] = arr;
        rebuildShows();
        renderVenueViews();
      }, (err) => console.warn("App de shows fora do alcance, usando a cópia do aparelho:", err && err.code));
    });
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
  function addDays(key, n) {
    const dt = dateFromKey(key);
    dt.setDate(dt.getDate() + n);
    return keyFromDate(dt);
  }
  const isKey = (k) => /^\d{4}-\d{2}-\d{2}$/.test(k || "");
  function dayMon(key) {
    const dt = dateFromKey(key);
    return `${dt.getDate()} ${MONTH_SHORT[dt.getMonth()]}`;
  }
  function shortBr(key) {
    const dt = dateFromKey(key);
    return `${pad2(dt.getDate())}/${pad2(dt.getMonth() + 1)}`;
  }
  function longEn(key) {
    const dt = dateFromKey(key);
    return `${WEEKDAY_EN[dt.getDay()]} ${dt.getDate()} ${MONTH_EN[dt.getMonth()]}`;
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  }
  const $ = (sel) => document.querySelector(sel);
  const uid = (p) => `${p}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  const firstName = (nome) => String(nome || "").trim().split(/\s+/)[0] || "";
  function initials(nome) {
    const words = String(nome || "?").trim().split(/\s+/).filter((w) => /\p{L}|\d/u.test(w));
    return ((words[0] || "?")[0] + (words[1] ? words[1][0] : "")).toUpperCase();
  }
  const avatar = (g, cls = "") => `<span class="avatar ${cls}" style="--c:${esc(g.cor || COLORS[0])}">${esc(initials(g.nome))}</span>`;

  function waDigits(raw) {
    const s = String(raw || "").trim();
    let d = s.replace(/\D/g, "");
    if (!d) return "";
    if (!s.startsWith("+") && !s.startsWith("00") && d.length <= 11) d = `55${d}`; // número brasileiro sem DDI
    if (s.startsWith("00")) d = d.slice(2);
    return d;
  }
  function igHandle(raw) {
    return String(raw || "").trim()
      .replace(/^https?:\/\/(www\.)?instagram\.com\//i, "")
      .replace(/^@/, "").replace(/[/?#].*$/, "");
  }

  /* feriados nacionais + do Rio, com o Carnaval (que manda no verão) */
  function easter(y) {
    const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4;
    const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
    const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4;
    const l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
    const month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
    return dateKey(y, month, day);
  }
  const holidayCache = {};
  function holidaysOf(y) {
    if (holidayCache[y]) return holidayCache[y];
    const e = easter(y);
    const h = {
      [dateKey(y, 1, 1)]: "Ano-novo",
      [dateKey(y, 1, 20)]: "São Sebastião",
      [addDays(e, -50)]: "Carnaval",
      [addDays(e, -49)]: "Carnaval",
      [addDays(e, -48)]: "Carnaval",
      [addDays(e, -47)]: "Carnaval",
      [addDays(e, -46)]: "Cinzas",
      [addDays(e, -2)]: "Sexta-feira Santa",
      [dateKey(y, 4, 21)]: "Tiradentes",
      [dateKey(y, 4, 23)]: "São Jorge",
      [dateKey(y, 5, 1)]: "Dia do Trabalho",
      [addDays(e, 60)]: "Corpus Christi",
      [dateKey(y, 9, 7)]: "Independência",
      [dateKey(y, 10, 12)]: "N. Sra. Aparecida",
      [dateKey(y, 11, 2)]: "Finados",
      [dateKey(y, 11, 15)]: "República",
      [dateKey(y, 11, 20)]: "Consciência Negra",
      [dateKey(y, 12, 25)]: "Natal",
      [dateKey(y, 12, 31)]: "Réveillon",
    };
    holidayCache[y] = h;
    return h;
  }
  const holidayOn = (key) => holidaysOf(Number(key.slice(0, 4)))[key] || "";

  /* ── leitura do estado ─────────────────────────────────── */
  function gigsOf(guestId) {
    return Object.values(gigs).filter((g) => g.guestId === guestId).sort(byGigDate);
  }
  function byGigDate(a, b) {
    return (a.data || "9999").localeCompare(b.data || "9999") || (a.hora || "").localeCompare(b.hora || "");
  }
  function stayEnd(g) {
    return isKey(g.partidaData) ? g.partidaData : g.chegadaData;
  }
  function inTown(g, key) {
    return isKey(g.chegadaData) && key >= g.chegadaData && key <= stayEnd(g);
  }
  function stayText(g) {
    if (!isKey(g.chegadaData)) return g.previsao || "Sem data ainda";
    const ap = g.confirmado ? "" : "~";
    return `${ap}${dayMon(g.chegadaData)}${isKey(g.partidaData) ? ` – ${ap}${dayMon(g.partidaData)}` : ""}`;
  }
  function gigSummary(g) {
    const gs = gigsOf(g.id);
    const fech = gs.filter(isClosed).length;
    const conv = gs.filter(isTalking).length;
    const parts = [];
    if (fech) parts.push(`${fech} data${fech > 1 ? "s" : ""} fechada${fech > 1 ? "s" : ""}`);
    if (conv) parts.push(`${conv} em conversa`);
    return parts.join(", ") || "Sem datas";
  }

  /* status, como no painel do aeroporto */
  function guestStatus(g) {
    if (!isKey(g.chegadaData)) return { code: "tbc", label: "A confirmar", sub: "" };
    const until = daysBetween(todayKey, g.chegadaData);
    if (until > 0 && !g.confirmado) {
      return { code: "prev", label: "Previsto", sub: until === 1 ? "amanhã?" : `em ~${until} dias` };
    }
    if (until > 1) return { code: "ok", label: "Confirmado", sub: `em ${until} dias` };
    if (until === 1) return { code: "ok", label: "Confirmado", sub: "amanhã" };
    if (until === 0) return { code: "hoje", label: "Chega hoje", sub: g.chegadaHora ? `às ${g.chegadaHora}` : "" };
    if (todayKey <= stayEnd(g) || !isKey(g.partidaData)) {
      const day = -until + 1;
      if (isKey(g.partidaData)) {
        const total = daysBetween(g.chegadaData, g.partidaData) + 1;
        const left = daysBetween(todayKey, g.partidaData);
        return { code: "rio", label: "No Rio", sub: left === 0 ? "vai hoje" : `dia ${day} de ${total}` };
      }
      return { code: "rio", label: "No Rio", sub: `dia ${day}` };
    }
    return { code: "foi", label: "Partiu", sub: dayMon(g.partidaData) };
  }
  const STATUS_ORDER = { rio: 0, hoje: 1, ok: 2, prev: 2, tbc: 3, foi: 4 };
  function sortedGuests() {
    return Object.values(guests).sort((a, b) => {
      const sa = guestStatus(a).code, sb = guestStatus(b).code;
      if (sa !== sb) return STATUS_ORDER[sa] - STATUS_ORDER[sb];
      if (sa === "foi") return (b.partidaData || "").localeCompare(a.partidaData || "");
      if (isKey(a.chegadaData) && isKey(b.chegadaData) && a.chegadaData !== b.chegadaData) return a.chegadaData.localeCompare(b.chegadaData);
      return (a.ordem || 99) - (b.ordem || 99) || String(a.nome).localeCompare(String(b.nome));
    });
  }

  /* ── listas ─────────────────────────────────────────────── */
  function renderBoard() {
    const list = $("#board-list");
    const arr = sortedGuests();
    if (!arr.length) {
      list.innerHTML = `<li class="cell cell-empty">Ninguém chegando por enquanto.</li>`;
      return;
    }
    list.innerHTML = arr.map((g) => {
      const st = guestStatus(g);
      const flag = flagOf(g.origem);
      const where = [g.cidade, g.origem].filter(Boolean).join(", ");
      const people = Number(g.pessoas) > 1 ? `${g.pessoas} pessoas` : "";
      const line3 = [[flag, where].filter(Boolean).join(" "), people, gigSummary(g)].filter(Boolean).join(" · ");
      return `<li><button class="cell" type="button" data-guest="${esc(g.id)}">
        ${avatar(g)}
        <span class="cell-main">
          <span class="cell-title">${esc(g.nome || "Sem nome")}</span>
          <span class="cell-sub">${esc(stayText(g))}</span>
          <span class="cell-meta">${esc(line3)}</span>
        </span>
        <span class="cell-trail">
          <span class="status st-${st.code}">${esc(st.label)}</span>
          ${st.sub ? `<span class="status-sub">${esc(st.sub)}</span>` : ""}
        </span>
        ${CHEV}
      </button></li>`;
    }).join("");
  }

  function dateBadge(gig) {
    const g = guests[gig.guestId];
    const c = g ? g.cor : "#8e8e93";
    if (!isKey(gig.data)) return `<span class="date-badge is-empty" style="--c:${esc(c)}"><small>dia</small><b>?</b></span>`;
    const dt = dateFromKey(gig.data);
    return `<span class="date-badge" style="--c:${esc(c)}"><small>${MONTH_SHORT[dt.getMonth()]}</small><b>${dt.getDate()}</b></span>`;
  }

  function gigCell(gig, opts = {}) {
    const g = guests[gig.guestId];
    const when = isKey(gig.data) ? `${cap(WEEKDAY_SHORT[dateFromKey(gig.data).getDay()])}${gig.hora ? ` · ${gig.hora}` : ""}` : "Sem dia";
    const casa = gig.casa || "Casa a definir";
    const title = opts.hideGuest ? casa : (g ? g.nome : "?");
    const sub = opts.hideGuest
      ? [when, gig.bairro, gig.cache].filter(Boolean).join(" · ")
      : [casa, when, gig.cache].filter(Boolean).join(" · ");
    return `<li><button class="cell${gig.status === "caiu" ? " is-off" : ""}" type="button" data-gig="${esc(gig.id)}">
      ${dateBadge(gig)}
      <span class="cell-main">
        <span class="cell-title">${esc(title)}</span>
        <span class="cell-sub">${esc(sub)}</span>
      </span>
      <span class="tag tag-${esc(gig.status || "sondando")}">${esc(GIG_STATUS_NAME[gig.status] || "Sondando")}</span>
      ${CHEV}
    </button></li>`;
  }

  function gigGroup(arr, empty) {
    return arr.length
      ? `<ul class="group list">${arr.map((g) => gigCell(g)).join("")}</ul>`
      : `<p class="section-footer section-footer-top">${empty}</p>`;
  }

  function renderNextGigs() {
    const arr = Object.values(gigs).filter((g) => g.status !== "caiu" && (!isKey(g.data) || g.data >= todayKey)).sort(byGigDate);
    $("#next-gigs").innerHTML = gigGroup(arr, "Nenhuma data ainda. Abra a ficha de alguém e toque em Adicionar data.");
  }

  /* ── agenda ─────────────────────────────────────────────── */
  function chooseDefaultMonth() {
    if (viewChosen) return;
    const keys = [];
    Object.values(guests).forEach((g) => {
      if (isKey(g.chegadaData) && stayEnd(g) >= todayKey) keys.push(g.chegadaData < todayKey ? todayKey : g.chegadaData);
    });
    Object.values(gigs).forEach((g) => { if (isKey(g.data) && g.data >= todayKey) keys.push(g.data); });
    const first = keys.sort()[0];
    if (first) view = { year: Number(first.slice(0, 4)), month: Number(first.slice(5, 7)) };
  }

  function renderAgenda() {
    chooseDefaultMonth();
    const { year, month } = view;
    $("#month-label").innerHTML = `${cap(MONTH_NAMES[month - 1])} <span>${year}</span>`;

    const first = new Date(year, month - 1, 1);
    const daysIn = new Date(year, month, 0).getDate();
    const lead = first.getDay();
    const all = sortedGuests();
    const cells = [];
    for (let i = 0; i < lead; i++) cells.push(`<span class="day is-blank"></span>`);
    for (let d = 1; d <= daysIn; d++) {
      const key = dateKey(year, month, d);
      const hol = holidayOn(key);
      const here = all.filter((g) => inTown(g, key));
      const dayGigs = Object.values(gigs).filter((g) => g.data === key && g.status !== "caiu").sort(byGigDate);
      const cls = ["day"];
      if (key === todayKey) cls.push("is-today");
      if (hol) cls.push("is-holiday");
      const events = dayGigs.map((x) => {
        const who = guests[x.guestId];
        return `<span class="ev${isClosed(x) ? "" : " is-open"}" style="--c:${esc(who ? who.cor : "#8e8e93")}"><i></i><b>${esc(firstName(who ? who.nome : "?"))}${x.casa ? ` · ${esc(x.casa)}` : ""}</b></span>`;
      }).join("");
      const stays = here.map((g) => {
        const c = [g.confirmado ? "" : "is-prev", g.chegadaData === key ? "is-start" : "", stayEnd(g) === key ? "is-end" : ""].filter(Boolean).join(" ");
        return `<i class="${c}" style="--c:${esc(g.cor)}"></i>`;
      }).join("");
      cells.push(`<button class="${cls.join(" ")}" type="button" data-day="${key}" aria-label="${d} de ${MONTH_NAMES[month - 1]}${hol ? `, ${hol}` : ""}">
        <span class="day-num">${d}</span>
        <span class="day-events">${events}</span>
        <span class="day-stays">${stays}</span>
      </button>`);
    }
    while (cells.length % 7) cells.push(`<span class="day is-blank"></span>`);
    $("#cal-grid").innerHTML = cells.join("");

    // feriados do mês numa linha só ("6–9 Carnaval · 10 Cinzas")
    const runs = [];
    for (let d = 1; d <= daysIn; d++) {
      const name = holidayOn(dateKey(year, month, d));
      if (!name) continue;
      const last = runs[runs.length - 1];
      if (last && last.name === name && last.to === d - 1) last.to = d;
      else runs.push({ name, from: d, to: d });
    }
    $("#cal-holidays").textContent = runs.length
      ? runs.map((r) => `${r.from}${r.to > r.from ? `–${r.to}` : ""} ${r.name}`).join(" · ")
      : "";

    const monthStart = dateKey(year, month, 1), monthEnd = dateKey(year, month, daysIn);
    const visiting = all.filter((g) => isKey(g.chegadaData) && g.chegadaData <= monthEnd && stayEnd(g) >= monthStart);
    $("#cal-legend").innerHTML = visiting.length
      ? visiting.map((g) => `<li><button class="cell cell-compact" type="button" data-guest="${esc(g.id)}">
          <span class="legend-line${g.confirmado ? "" : " is-prev"}" style="--c:${esc(g.cor)}"></span>
          <span class="cell-main"><span class="cell-title">${esc(g.nome)}</span></span>
          <span class="cell-value">${esc(stayText(g))}</span>
          ${CHEV}
        </button></li>`).join("")
      : `<li class="cell cell-empty">Ninguém no Rio neste mês, por enquanto.</li>`;

    const undated = all.filter((g) => !isKey(g.chegadaData));
    $("#undated").textContent = undated.length ? `Sem data de chegada: ${undated.map((g) => g.nome).join(", ")}.` : "";

    $("#month-gigs-title").textContent = `Datas em ${MONTH_NAMES[month - 1]}`;
    const mg = Object.values(gigs).filter((g) => isKey(g.data) && g.data >= monthStart && g.data <= monthEnd).sort(byGigDate);
    $("#month-gigs").innerHTML = gigGroup(mg, `Nada marcado em ${MONTH_NAMES[month - 1]}. Toque num dia pra marcar.`);
  }

  /* ── ficha ──────────────────────────────────────────────── */
  /* ── casas ──────────────────────────────────────────────── */
  // "Bar Escuta" e "Escuta" são a mesma casa
  const venueKey = (s) => norm(s).replace(/^(bar|casa|clube|club|the)\s+/, "").replace(/[^a-z0-9]+/g, "");
  // um contato do app de shows pode cuidar de várias: "Major, Sala e Fugaz"
  function casaKeys(casa) {
    const parts = String(casa || "").split(/\s*(?:,|\/|&|\+|\se\s)\s*/).map(venueKey);
    return [...new Set([venueKey(casa), ...parts])].filter(Boolean);
  }
  const sameVenue = (casa, v) => !!casa && casaKeys(casa).includes(venueKey(v.nome));

  // o que o app de shows sabe desta casa
  function showsInfo(v) {
    if (!venueKey(v.nome)) return { contacts: [], deals: [] };
    const nome = norm(v.nome);
    const quem = norm(v.contato);
    const contacts = shows.contacts.filter((c) => {
      if (c.casa) return sameVenue(c.casa, v);
      const n = norm(c.nome);
      // sem casa no cadastro: "Renata Calma" é a Renata, da Calma
      return (quem && n === quem) || (nome.length >= 4 && ` ${n} `.includes(` ${nome} `));
    });
    const deals = shows.deals.filter((d) => sameVenue(d.casa, v));
    return { contacts, deals };
  }
  function pickContact(v, info) {
    const quem = norm(v.contato);
    const withWa = info.contacts.filter((c) => waDigits(c.whatsapp));
    return (quem && withWa.find((c) => norm(c.nome).startsWith(quem))) || withWa[0] || info.contacts[0] || null;
  }
  const venueContact = (v, info) => v.contato || (pickContact(v, info) || {}).nome || "";
  const venuePhone = (v, info) => v.whatsapp || (pickContact(v, info) || {}).whatsapp || "";
  function venueBairro(v, info) {
    if (v.bairro) return v.bairro;
    const src = [...info.contacts, ...info.deals].find((x) => x.bairro || x.cidade);
    return src ? src.bairro || src.cidade : "";
  }
  const gigsAt = (v) => (venueKey(v.nome) ? Object.values(gigs).filter((x) => sameVenue(x.casa, v)).sort(byGigDate) : []);
  const gigOfAt = (guestId, v) => gigsOf(guestId).find((x) => x.status !== "caiu" && sameVenue(x.casa, v)) || null;

  const sortedVenues = () => Object.values(venues).sort((a, b) => String(a.nome).localeCompare(String(b.nome), "pt-BR"));

  /* Casas que aparecem no app de shows (contatos e negociações) e ainda
     não estão na lista. Abrir uma e oferecer alguém já traz ela pra cá. */
  function showsOnlyVenues() {
    const have = new Set();
    Object.values(venues).forEach((v) => have.add(venueKey(v.nome)));
    const hidden = new Set(config.casasOcultas || []);
    const map = new Map();
    const add = (casa, extra) => {
      const nome = String(casa || "").trim();
      const k = venueKey(nome);
      // "Quinta m…": nome cortado na importação da agenda
      if (!k || /…$/.test(nome) || hidden.has(k) || casaKeys(nome).some((x) => have.has(x))) return;
      const e = map.get(k) || { vkey: k, nome, lugar: "", contatos: [], negociacoes: 0 };
      if (!e.lugar) e.lugar = extra.bairro || extra.cidade || "";
      if (extra.contato && !e.contatos.includes(extra.contato)) e.contatos.push(extra.contato);
      if (extra.deal) e.negociacoes++;
      map.set(k, e);
    };
    shows.contacts.forEach((c) => add(c.casa, { contato: c.nome, bairro: c.bairro, cidade: c.cidade }));
    shows.deals.forEach((d) => { if (!d.cortado) add(d.casa, { bairro: d.bairro, deal: true }); });
    return [...map.values()].sort((a, b) =>
      (b.contatos.length > 0) - (a.contatos.length > 0) || b.negociacoes - a.negociacoes || a.nome.localeCompare(b.nome, "pt-BR"));
  }
  const virtualVenue = (e) => ({ ...VENUE_FIELDS, nome: e.nome, bairro: e.lugar });

  function findVenue(nome) {
    const k = venueKey(nome);
    if (!k) return null;
    const v = Object.values(venues).find((x) => venueKey(x.nome) === k);
    if (v) return v;
    const e = showsOnlyVenues().find((x) => x.vkey === k);
    return e ? virtualVenue(e) : null;
  }

  const PLACE_COLORS = ["#5856d6", "#ff9500", "#30b0c7", "#af52de", "#ff2d55", "#34c759", "#a2845e", "#007aff"];
  function placeColor(nome) {
    let h = 0;
    for (const ch of norm(nome)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    return PLACE_COLORS[h % PLACE_COLORS.length];
  }
  const placeIcon = (nome, cls = "") =>
    `<span class="avatar avatar-place ${cls}" style="--c:${placeColor(nome)}">${esc(initials(String(nome || "").replace(/\s(de|da|do|das|dos|com|e)\s/gi, " ")))}</span>`;
  const gigTag = (gig) => `<span class="tag tag-${esc(gig.status || "sondando")}">${esc(GIG_STATUS_NAME[gig.status] || "Sondando")}</span>`;

  function renderCasas() {
    const list = sortedVenues();
    $("#venue-list").innerHTML = list.length ? list.map((v) => {
      const info = showsInfo(v);
      const sub = [venueBairro(v, info), venueContact(v, info)].filter(Boolean).join(" · ");
      const here = gigsAt(v).filter((x) => x.status !== "caiu");
      const meta = here.length
        ? here.map((x) => `${firstName((guests[x.guestId] || {}).nome) || "?"} ${(GIG_STATUS_NAME[x.status] || "sondando").toLowerCase()}`).join(" · ")
        : v.som;
      return `<li><button class="cell" type="button" data-venue="${esc(v.id)}">
        ${placeIcon(v.nome)}
        <span class="cell-main">
          <span class="cell-title">${esc(v.nome)}</span>
          <span class="cell-sub${sub ? "" : " is-faint"}">${esc(sub || "Sem contato ainda")}</span>
          ${meta ? `<span class="cell-meta">${esc(meta)}</span>` : ""}
        </span>
        ${CHEV}
      </button></li>`;
    }).join("") : `<li class="cell cell-empty">Nenhuma casa. Toque no + pra pôr uma.</li>`;

    const extra = showsOnlyVenues();
    const shown = benoExpanded ? extra : extra.slice(0, 8);
    $("#shows-title").hidden = !extra.length;
    $("#shows-list").hidden = !extra.length;
    $("#shows-note").textContent = extra.length
      ? "Dos seus contatos e negociações no app de shows. Abra uma pra salvar aqui ou oferecer alguém."
      : "";
    $("#shows-list").innerHTML = shown.map((e) => {
      const sub = [e.lugar, e.contatos[0]].filter(Boolean).join(" · ");
      const meta = e.negociacoes ? `${e.negociacoes} negociaç${e.negociacoes === 1 ? "ão" : "ões"} no app` : "contato salvo no app";
      return `<li><button class="cell" type="button" data-vkey="${esc(e.vkey)}">
        ${placeIcon(e.nome, "is-muted")}
        <span class="cell-main">
          <span class="cell-title">${esc(e.nome)}</span>
          ${sub ? `<span class="cell-sub">${esc(sub)}</span>` : ""}
          <span class="cell-meta">${esc(meta)}</span>
        </span>
        ${CHEV}
      </button></li>`;
    }).join("") + (extra.length > shown.length
      ? `<li><button id="shows-more" class="row row-action" type="button">Mostrar todas (${extra.length})</button></li>`
      : "");

    // sugestões no campo "Casa / festa" da data
    $("#venue-names").innerHTML = [...list.map((v) => v.nome), ...extra.map((e) => e.nome)]
      .map((n) => `<option value="${esc(n)}"></option>`).join("");
  }

  /* ── ficha da casa ─────────────────────────────────────── */
  const venueModal = $("#venue-modal");
  const VENUE_INPUTS = ["nome", "bairro", "som", "noites", "contato", "whatsapp", "instagram", "notas"];

  function openVenue(id, vkey) {
    let base;
    if (id && venues[id]) base = venues[id];
    else if (vkey) {
      const e = showsOnlyVenues().find((x) => x.vkey === vkey);
      if (!e) return;
      base = virtualVenue(e);
    } else base = { ...VENUE_FIELDS };
    venueState = { id: id && venues[id] ? id : null, vkey: vkey || null };
    VENUE_INPUTS.forEach((f) => { $(`#vn-${f}`).value = base[f] || ""; });
    $("#venue-title").textContent = venueState.id ? "Casa" : vkey ? "Do app de shows" : "Nova casa";
    $("#vn-delete").textContent = venueState.id ? "Tirar da lista" : "Esconder desta lista";
    $("#vn-delete").hidden = !venueState.id && !vkey;
    renderVenue();
    openModal(venueModal);
    if (!venueState.id && !vkey) setTimeout(() => $("#vn-nome").focus(), 60);
  }

  // a casa como está no formulário, com o que foi digitado por cima do salvo
  function venueFromForm() {
    const base = (venueState && venueState.id && venues[venueState.id]) || {};
    const v = { ...VENUE_FIELDS, ...base };
    VENUE_INPUTS.forEach((f) => { v[f] = $(`#vn-${f}`).value.trim(); });
    return v;
  }

  function renderVenue() {
    if (!venueState) return;
    const v = venueFromForm();
    const info = showsInfo(v);
    const pc = pickContact(v, info);
    // o que vem do app de shows aparece no lugar vazio, sem ser gravado aqui
    $("#vn-contato").placeholder = (pc && pc.nome) || "Nome";
    $("#vn-whatsapp").placeholder = (pc && pc.whatsapp) || "Com DDD";
    $("#vn-bairro").placeholder = venueBairro({ ...v, bairro: "" }, info) || "Adicionar";
    const notes = [];
    if (info.contacts.length) notes.push(`No app de shows: ${info.contacts.map((c) => c.nome).filter(Boolean).join(", ")}.`);
    if (info.deals.length) {
      const fechou = info.deals.filter((d) => d.etapa === "fechado" || d.etapa === "tocou").length;
      const n = info.deals.length;
      notes.push(`${n === 1 ? "1 negociação sua" : `${n} negociações suas`} com eles${fechou ? `, ${fechou} fechada${fechou === 1 ? "" : "s"}` : ""}.`);
    }
    $("#vn-shows-note").textContent = notes.join(" ");
    $("#vn-wa").disabled = !waDigits(venuePhone(v, info));
    $("#vn-ig").disabled = !igHandle(v.instagram);
    $("#vn-app").hidden = !v.app;
    $("#vn-app-label").textContent = APP_NAMES[v.app] || "Agenda";
    venueModal.querySelector(".actions").classList.toggle("actions-3", !!v.app);

    const active = sortedGuests().filter((g) => guestStatus(g).code !== "foi");
    $("#vn-offer").innerHTML = active.length ? active.map((g) => {
      const gig = gigOfAt(g.id, v);
      return `<li><button class="cell cell-compact" type="button" data-offer="${esc(g.id)}">
        ${avatar(g, "avatar-small")}
        <span class="cell-main">
          <span class="cell-title">${esc(g.nome)}</span>
          <span class="cell-meta">${esc(stayText(g))}</span>
        </span>
        ${gig ? gigTag(gig) : `<span class="cell-value cell-link">Oferecer</span>`}
      </button></li>`;
    }).join("") : `<li class="cell cell-empty">Ninguém chegando agora.</li>`;

    const here = gigsAt(v);
    $("#vn-gigs-title").hidden = !here.length;
    $("#vn-gigs").innerHTML = here.length ? `<ul class="group list">${here.map((x) => gigCell(x)).join("")}</ul>` : "";
  }

  function saveVenue(closeAfter = true) {
    const v = venueFromForm();
    if (!v.nome) {
      showToast("Ponha o nome da casa.");
      $("#vn-nome").focus();
      return null;
    }
    let id = venueState.id;
    let base = id ? venues[id] : null;
    if (!id) {
      // a mesma casa já está na lista: completa ela em vez de duplicar
      base = Object.values(venues).find((x) => venueKey(x.nome) === venueKey(v.nome)) || null;
      id = base ? base.id : (venues[venueKey(v.nome).slice(0, 32)] ? uid("v") : venueKey(v.nome).slice(0, 32));
    }
    const { id: _drop, ...prev } = base || { ...VENUE_FIELDS };
    const next = { ...VENUE_FIELDS, ...prev };
    // editando, vale tudo (até apagar um campo); trazendo pra lista, só completa
    VENUE_INPUTS.forEach((f) => { if (venueState.id || v[f]) next[f] = v[f]; });
    const changed = !base || VENUE_INPUTS.some((f) => (base[f] || "") !== next[f]);
    if (changed) write({ venues: { [id]: { ...next, atualizado: Date.now() } } });
    venueState = { id, vkey: null };
    if (closeAfter) {
      closeModal(venueModal);
      if (changed) showToast("Casa salva.");
    }
    return id;
  }

  $("#vn-save").addEventListener("click", () => saveVenue(true));
  $("#vn-delete").addEventListener("click", () => {
    if (!venueState) return;
    if (!venueState.id) {
      const ocultas = [...new Set([...(config.casasOcultas || []), venueState.vkey])];
      closeModal(venueModal);
      write({ config: { geral: { ...config, casasOcultas: ocultas } } });
      showToast("Escondida. No app de shows ela continua.");
      return;
    }
    const v = venues[venueState.id];
    if (!v || !confirm(`Tirar ${v.nome} da lista?`)) return;
    closeModal(venueModal);
    write({ venues: { [v.id]: isSeedVenue(v.id) ? { deleted: true } : null } });
    showToast(`${v.nome} saiu da lista.`);
  });
  venueModal.addEventListener("input", (e) => {
    if (["vn-nome", "vn-contato", "vn-whatsapp", "vn-instagram"].includes(e.target.id)) renderVenue();
  });
  venueModal.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b || !venueState) return;
    const v = venueFromForm();
    if (b.id === "vn-wa") {
      const n = waDigits(venuePhone(v, showsInfo(v)));
      if (n) window.open(`https://wa.me/${n}`, "_blank", "noopener");
    } else if (b.id === "vn-ig") {
      const h = igHandle(v.instagram);
      if (h) window.open(`https://instagram.com/${encodeURIComponent(h)}`, "_blank", "noopener");
    } else if (b.id === "vn-app") {
      if (v.app) window.open(v.app, "_blank", "noopener");
    } else if (b.dataset.offer) {
      const gig = gigOfAt(b.dataset.offer, v);
      if (gig) {
        closeModal(venueModal);
        openGig(gig.id);
        return;
      }
      const id = saveVenue(false);
      if (!id) return;
      closeModal(venueModal);
      offerTo(b.dataset.offer, id);
    } else if (b.dataset.gig) {
      closeModal(venueModal);
      openGig(b.dataset.gig);
    }
  });

  /* ── oferecer alguém pras casas (a partir da ficha) ──────── */
  const offerModal = $("#offer-modal");
  function openOffer(guestId) {
    if (!guests[guestId]) return;
    offerGuestId = guestId;
    renderOffer();
    openModal(offerModal);
  }
  function renderOffer() {
    const g = guests[offerGuestId];
    if (!g) return;
    $("#offer-title").textContent = `Oferecer ${firstName(g.nome)}`;
    $("#offer-sub").textContent = `No Rio ${periodBr(g)}`;
    $("#offer-list").innerHTML = sortedVenues().map((v) => {
      const info = showsInfo(v);
      const gig = gigOfAt(g.id, v);
      const sub = [venueContact(v, info), waDigits(venuePhone(v, info)) ? "" : "sem WhatsApp"].filter(Boolean).join(" · ");
      return `<li><button class="cell cell-compact" type="button" data-offer-venue="${esc(v.id)}">
        ${placeIcon(v.nome, "avatar-small")}
        <span class="cell-main">
          <span class="cell-title">${esc(v.nome)}</span>
          ${sub ? `<span class="cell-meta">${esc(sub)}</span>` : ""}
        </span>
        ${gig ? gigTag(gig) : `<span class="cell-value cell-link">Oferecer</span>`}
      </button></li>`;
    }).join("") || `<li class="cell cell-empty">Nenhuma casa na lista.</li>`;
  }
  offerModal.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    const guestId = offerGuestId;
    if (!b || !guestId) return;
    if (b.dataset.offerVenue) {
      const v = venues[b.dataset.offerVenue];
      if (!v) return;
      const gig = gigOfAt(guestId, v);
      closeModal(offerModal);
      if (gig) openGig(gig.id);
      else offerTo(guestId, v.id);
    } else if (b.id === "offer-free") {
      closeModal(offerModal);
      openMsg("pitch", guestId);
    }
  });

  function offerTo(guestId, venueId) {
    const v = venues[venueId];
    if (!v) return;
    const info = showsInfo(v);
    openMsg("pitch", guestId, { phone: venuePhone(v, info), contato: venueContact(v, info), casa: v.nome, bairro: venueBairro(v, info) });
  }

  /* Mandou ou copiou a oferta pra uma casa: entra como "sondando" nas
     datas, pra nada ficar só na memória. Uma vez por casa e pessoa. */
  function markOffered() {
    const st = msgState;
    if (!st || !st.casa || st.marked || !guests[st.guestId]) return false;
    st.marked = true;
    if (gigOfAt(st.guestId, { nome: st.casa })) return false;
    write({ gigs: { [uid("d")]: {
      guestId: st.guestId, status: "sondando", data: "", hora: "",
      casa: st.casa, bairro: st.bairro || "", cache: "",
      contato: st.contato || "", telefone: st.phone || "",
      obs: `Oferecido em ${shortBr(todayKey)}.`, atualizado: Date.now(),
    } } });
    return true;
  }

  function renderVenueViews() {
    renderCasas();
    if (venueState && !venueModal.hidden) renderVenue();
    if (offerGuestId && !offerModal.hidden) renderOffer();
  }

  const panel = $("#guest-panel");

  function openGuest(id) {
    if (!guests[id]) return;
    activeGuestId = id;
    panel.querySelectorAll("[data-f]").forEach((input) => {
      if (input.type === "checkbox") input.checked = !!guests[id][input.dataset.f];
      else input.value = guests[id][input.dataset.f] || "";
    });
    $("#back-label").textContent = TAB_TITLES[currentTab] || "Chegadas";
    renderGuestPanel();
    panel.hidden = false;
    $("#backdrop").hidden = false;
    panel.scrollTop = 0;
    document.body.classList.add("panel-open");
  }

  function closeGuest() {
    // o campo em edição grava antes de fechar
    const active = document.activeElement;
    if (active && active.dataset && active.dataset.f && panel.contains(active)) active.blur();
    activeGuestId = null;
    panel.hidden = true;
    $("#backdrop").hidden = true;
    document.body.classList.remove("panel-open");
  }

  function renderGuestPanel() {
    const g = guests[activeGuestId];
    if (!g) { if (activeGuestId) closeGuest(); return; }
    // campos que outra pessoa mudou (sem mexer no que está sendo digitado)
    panel.querySelectorAll("[data-f]").forEach((input) => {
      if (input.type === "checkbox") { input.checked = !!g[input.dataset.f]; return; }
      if (input === document.activeElement) return;
      const v = g[input.dataset.f] || "";
      if (input.value !== String(v)) input.value = v;
    });
    const av = $("#gp-avatar");
    av.style.setProperty("--c", g.cor || COLORS[0]);
    av.textContent = initials(g.nome);
    const st = guestStatus(g);
    const flag = flagOf(g.origem);
    $("#gp-status").innerHTML = `<span class="status st-${st.code}">${esc(st.label)}</span>${st.sub ? ` · ${esc(st.sub)}` : ""}<br>${flag ? `${flag} ` : ""}${esc(stayText(g))}`;
    $("#gp-wa").disabled = !waDigits(g.whatsapp);
    $("#gp-ig").disabled = !igHandle(g.instagram);

    const gs = gigsOf(g.id);
    const fech = gs.filter(isClosed).length;
    $("#gp-gig-count").textContent = gs.length ? `${fech} de ${gs.length} fechada${fech === 1 ? "" : "s"}` : "";
    $("#gp-gigs").innerHTML = gs.map((x) => gigCell(x, { hideGuest: true })).join("");

    const ck = g.checklist || [];
    const done = ck.filter((c) => c.feito).length;
    $("#gp-check-count").textContent = ck.length ? `${done} de ${ck.length}` : "";
    $("#gp-check").innerHTML = ck.length
      ? ck.map((c) => `<li class="ck-row${c.feito ? " is-done" : ""}">
          <button class="ck" type="button" data-ck="${esc(c.id)}" aria-pressed="${c.feito ? "true" : "false"}"><i class="ck-circle"></i><span>${esc(c.t)}</span></button>
          <button class="ck-del" type="button" data-ck-del="${esc(c.id)}" aria-label="Tirar ${esc(c.t)}">
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>
          </button>
        </li>`).join("")
      : `<li><button id="ck-template" class="row row-action" type="button">Usar checklist padrão</button></li>`;
  }

  function guestDoc(g) {
    const { id, ...rest } = g;
    return rest;
  }

  function saveGuest(id, patch) {
    const g = guests[id];
    if (!g) return;
    return write({ guests: { [id]: { ...guestDoc(g), ...patch, atualizado: Date.now() } } });
  }

  function createGuest(nome) {
    const id = uid("h");
    const used = new Set(Object.values(guests).map((g) => g.cor));
    const cor = COLORS.find((c) => !used.has(c)) || COLORS[Object.keys(guests).length % COLORS.length];
    const ordem = Math.max(0, ...Object.values(guests).map((g) => g.ordem || 0)) + 1;
    write({ guests: { [id]: { ...GUEST_FIELDS, nome, cor, ordem, checklist: makeChecklist(), criado: Date.now() } } });
    openGuest(id);
  }

  function deleteGuest(id) {
    const g = guests[id];
    if (!g) return;
    const gs = gigsOf(id);
    const extra = gs.length ? ` e as ${gs.length} data(s)` : "";
    if (!confirm(`Tirar ${g.nome}${extra} da lista?`)) return;
    const changes = { guests: { [id]: SEED_GUESTS[id] ? { deleted: true } : null }, gigs: {} };
    gs.forEach((x) => { changes.gigs[x.id] = isSeedGig(x.id) ? { deleted: true } : null; });
    closeGuest();
    write(changes);
    showToast(`${g.nome} saiu da lista.`);
  }

  panel.addEventListener("change", (e) => {
    const f = e.target.dataset && e.target.dataset.f;
    if (!f || !activeGuestId) return;
    if (e.target.type === "checkbox") { saveGuest(activeGuestId, { [f]: e.target.checked }); return; }
    let v = e.target.value;
    if (typeof v === "string" && e.target.tagName !== "TEXTAREA") v = v.trim();
    if (f === "nome" && !v) { e.target.value = guests[activeGuestId].nome; return; }
    if ((guests[activeGuestId][f] || "") === v) return;
    saveGuest(activeGuestId, { [f]: v });
  });

  panel.addEventListener("click", (e) => {
    const t = e.target.closest("button");
    if (!t || !activeGuestId) return;
    const g = guests[activeGuestId];
    if (t.dataset.close !== undefined) closeGuest();
    else if (t.dataset.gig) openGig(t.dataset.gig);
    else if (t.dataset.ck) {
      const checklist = g.checklist.map((c) => (c.id === t.dataset.ck ? { ...c, feito: !c.feito } : c));
      saveGuest(g.id, { checklist });
    } else if (t.dataset.ckDel) {
      saveGuest(g.id, { checklist: g.checklist.filter((c) => c.id !== t.dataset.ckDel) });
    } else if (t.id === "ck-template") {
      saveGuest(g.id, { checklist: makeChecklist() });
    } else if (t.id === "gp-add-gig") {
      openGig(null, { guestId: g.id });
    } else if (t.id === "gp-wa") {
      const n = waDigits(g.whatsapp);
      if (n) window.open(`https://wa.me/${n}`, "_blank", "noopener");
    } else if (t.id === "gp-ig") {
      const h = igHandle(g.instagram);
      if (h) window.open(`https://instagram.com/${encodeURIComponent(h)}`, "_blank", "noopener");
    } else if (t.id === "gp-welcome") {
      openMsg("welcome", g.id);
    } else if (t.id === "gp-pitch") {
      openOffer(g.id);
    } else if (t.id === "gp-delete") {
      deleteGuest(g.id);
    }
  });

  $("#gp-check-add").addEventListener("submit", (e) => {
    e.preventDefault();
    const input = $("#gp-check-input");
    const t = input.value.trim();
    if (!t || !activeGuestId) return;
    const g = guests[activeGuestId];
    saveGuest(g.id, { checklist: [...(g.checklist || []), { id: uid("c"), t, feito: false }] });
    input.value = "";
    input.focus();
  });

  /* ── novo hóspede ──────────────────────────────────────── */
  const newModal = $("#new-modal");
  $("#new-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const input = $("#ng-nome");
    const nome = input.value.trim();
    if (!nome) { input.focus(); return; }
    input.value = "";
    closeModal(newModal);
    createGuest(nome);
  });

  /* ── data (gig) ─────────────────────────────────────────── */
  const gigModal = $("#gig-modal");
  $("#gg-status").innerHTML = GIG_STATUS.map((s) => `<option value="${s.id}">${s.nome}</option>`).join("");

  function openGig(id, preset = {}) {
    const gig = id ? gigs[id] : null;
    activeGigId = gig ? id : null;
    const sel = $("#gg-guest");
    sel.innerHTML = sortedGuests().map((g) => `<option value="${esc(g.id)}">${esc(g.nome)}</option>`).join("");
    const src = gig || { guestId: preset.guestId || (sortedGuests()[0] || {}).id, data: preset.data || "", status: "sondando" };
    sel.value = src.guestId || "";
    $("#gg-status").value = src.status || "sondando";
    $("#gg-data").value = src.data || "";
    $("#gg-hora").value = src.hora || "";
    $("#gg-casa").value = src.casa || "";
    $("#gg-bairro").value = src.bairro || "";
    $("#gg-cache").value = src.cache || "";
    $("#gg-contato").value = src.contato || "";
    $("#gg-tel").value = src.telefone || "";
    $("#gg-obs").value = src.obs || "";
    $("#gig-title").textContent = gig ? "Data" : "Nova data";
    $("#gg-delete").hidden = !gig;
    openModal(gigModal);
  }

  function readGigForm() {
    return {
      guestId: $("#gg-guest").value,
      status: $("#gg-status").value,
      data: $("#gg-data").value,
      hora: $("#gg-hora").value,
      casa: $("#gg-casa").value.trim(),
      bairro: $("#gg-bairro").value.trim(),
      cache: $("#gg-cache").value.trim(),
      contato: $("#gg-contato").value.trim(),
      telefone: $("#gg-tel").value.trim(),
      obs: $("#gg-obs").value.trim(),
    };
  }

  function saveGig(closeAfter = true) {
    const data = readGigForm();
    if (!data.guestId) { showToast("Escolha quem toca."); return null; }
    if (!data.data && !data.casa) { showToast("Ponha pelo menos o dia ou a casa."); return null; }
    const id = activeGigId || uid("d");
    const { id: _drop, ...prev } = activeGigId ? gigs[activeGigId] : {};
    write({ gigs: { [id]: { ...prev, ...data, atualizado: Date.now() } } });
    activeGigId = id;
    if (closeAfter) {
      closeModal(gigModal);
      showToast("Data salva.");
    }
    return id;
  }

  $("#gg-save").addEventListener("click", () => saveGig(true));
  // escolheu uma casa da lista: completa bairro, contato e WhatsApp vazios
  $("#gg-casa").addEventListener("change", () => {
    const v = findVenue($("#gg-casa").value);
    if (!v) return;
    const info = showsInfo(v);
    const fill = (sel, val) => { if (!$(sel).value.trim() && val) $(sel).value = val; };
    fill("#gg-bairro", venueBairro(v, info));
    fill("#gg-contato", venueContact(v, info));
    fill("#gg-tel", venuePhone(v, info));
  });
  $("#gg-delete").addEventListener("click", () => {
    if (!activeGigId || !confirm("Apagar esta data?")) return;
    write({ gigs: { [activeGigId]: isSeedGig(activeGigId) ? { deleted: true } : null } });
    activeGigId = null;
    closeModal(gigModal);
    showToast("Data apagada.");
  });
  $("#gg-msg").addEventListener("click", () => {
    const id = saveGig(false);
    if (!id) return;
    const g = gigs[id];
    closeModal(gigModal);
    openMsg("pitch", g.guestId, { phone: g.telefone, contato: g.contato });
  });

  /* ── mensagens prontas ─────────────────────────────────── */
  // quem assina: o que foi gravado, ou Beno enquanto ninguém mudou
  const hostName = () => String(config.anfitriao != null ? config.anfitriao : "Beno").trim();

  function welcomeText(g) {
    const sign = hostName();
    const around = g.confirmado ? "" : "around ";
    const lines = [`Hey ${firstName(g.nome)}! 🌴`, "So happy to host you in Rio de Janeiro.", ""];
    if (isKey(g.chegadaData)) {
      lines.push(`✈️ Arrival: ${around}${longEn(g.chegadaData)}${g.chegadaHora ? ` · ${g.chegadaHora}` : ""}${g.chegadaVoo ? ` · ${g.chegadaVoo}` : ""}`);
    }
    if (g.transfer) lines.push(`🚕 From the airport: ${g.transfer}`);
    if (g.hospedagem) lines.push(`🏠 Staying at: ${g.hospedagem}`);
    const gs = gigsOf(g.id).filter(isClosed);
    lines.push("");
    if (gs.length) {
      lines.push("🎧 Your dates:");
      gs.forEach((x) => {
        const when = isKey(x.data) ? longEn(x.data) : "date tbc";
        lines.push(`• ${when}${x.hora ? ` · ${x.hora}` : ""} — ${[x.casa, x.bairro].filter(Boolean).join(", ") || "venue tbc"}`);
      });
    } else {
      lines.push("🎧 Dates: we're closing them now — I'll keep you posted here.");
    }
    if (isKey(g.partidaData)) {
      lines.push("", `✈️ Departure: ${around}${longEn(g.partidaData)}${g.partidaHora ? ` · ${g.partidaHora}` : ""}${g.partidaVoo ? ` · ${g.partidaVoo}` : ""}`);
    }
    lines.push("", "Anything you need, just text me here. Bem-vindo! 🇧🇷");
    if (sign) lines.push(`— ${sign}`);
    return lines.join("\n");
  }

  function periodBr(g) {
    const ap = g.confirmado ? "" : "mais ou menos ";
    if (isKey(g.chegadaData) && isKey(g.partidaData)) return `${ap}de ${shortBr(g.chegadaData)} a ${shortBr(g.partidaData)}`;
    if (isKey(g.chegadaData)) return `${ap}a partir de ${shortBr(g.chegadaData)}`;
    return g.previsao ? `em ${g.previsao}` : "nos próximos meses";
  }

  function pitchText(g, contato) {
    const sign = hostName();
    const origem = [g.cidade, g.origem].filter(Boolean).join(", ");
    const lines = [`Oi${contato ? `, ${firstName(contato)}` : ""}! Tudo bem?`, ""];
    lines.push(`Vou receber ${g.nome}${origem ? ` (${origem})` : ""} aqui no Rio ${periodBr(g)}.`);
    if (g.bio) lines.push("", g.bio.trim());
    if (g.link) lines.push("", `🎧 ${g.link}`);
    const ig = igHandle(g.instagram);
    if (ig) lines.push(`📷 instagram.com/${ig}`);
    lines.push("", "Rola uma data com vocês nesse período? Bora fazer acontecer!");
    if (sign) lines.push(`— ${sign}`);
    return lines.join("\n");
  }

  const msgModal = $("#msg-modal");
  function openMsg(kind, guestId, extra = {}) {
    const g = guests[guestId];
    if (!g) return;
    msgState = { kind, guestId, ...extra };
    $("#msg-sign").value = hostName();
    fillMsg();
    if (kind === "welcome") {
      $("#msg-title").textContent = "Boas-vindas";
      $("#msg-hint").textContent = waDigits(g.whatsapp)
        ? `Em inglês, com chegada, onde fica e as datas fechadas. Vai pro WhatsApp de ${firstName(g.nome)}.`
        : "Em inglês, com chegada, onde fica e as datas fechadas. Sem WhatsApp na ficha, o WhatsApp abre pra você escolher a conversa.";
    } else {
      $("#msg-title").textContent = extra.casa ? extra.casa : "Oferecer";
      if (extra.casa) {
        const to = waDigits(extra.phone)
          ? `Vai pro WhatsApp ${extra.contato ? `de ${firstName(extra.contato)}` : "da casa"}.`
          : "A casa ainda não tem WhatsApp aqui — o WhatsApp abre pra você escolher a conversa.";
        $("#msg-hint").textContent = `${to} Ao mandar, entra nas datas como sondando.`;
      } else {
        $("#msg-hint").textContent = waDigits(extra.phone)
          ? "Vai pro WhatsApp da casa desta data."
          : "Pra mandar pras casas e festas. O WhatsApp abre pra você escolher a conversa. A bio e o link vêm da ficha.";
      }
    }
    openModal(msgModal);
  }
  function fillMsg() {
    if (!msgState) return;
    const g = guests[msgState.guestId];
    if (!g) return;
    $("#msg-text").value = msgState.kind === "welcome" ? welcomeText(g) : pitchText(g, msgState.contato);
  }
  $("#msg-sign").addEventListener("change", (e) => {
    const v = e.target.value.trim();
    if (v === hostName()) return;
    write({ config: { geral: { ...config, anfitriao: v } } });
    fillMsg();
  });
  $("#msg-wa").addEventListener("click", () => {
    if (!msgState) return;
    const g = guests[msgState.guestId];
    const text = $("#msg-text").value;
    const n = msgState.kind === "welcome" ? waDigits(g && g.whatsapp) : waDigits(msgState.phone);
    window.open(`https://wa.me/${n}?text=${encodeURIComponent(text)}`, "_blank", "noopener");
    if (markOffered()) showToast(`${firstName(g.nome)} · ${msgState.casa}: sondando.`);
  });
  $("#msg-copy").addEventListener("click", async () => {
    const ta = $("#msg-text");
    try {
      await navigator.clipboard.writeText(ta.value);
    } catch (err) {
      ta.select();
      document.execCommand("copy");
    }
    showToast(markOffered() ? "Copiado. Entrou nas datas como sondando." : "Copiado");
  });

  /* ── dia da agenda ─────────────────────────────────────── */
  const dayModal = $("#day-modal");
  function openDay(key) {
    activeDayKey = key;
    renderDay();
    openModal(dayModal);
  }
  function renderDay() {
    const key = activeDayKey;
    if (!key) return;
    const dt = dateFromKey(key);
    $("#day-title").textContent = `${cap(WEEKDAY_SHORT[dt.getDay()])}, ${dt.getDate()} de ${MONTH_NAMES[dt.getMonth()]}`;
    $("#day-sub").textContent = holidayOn(key);
    const here = sortedGuests().filter((g) => inTown(g, key));
    const dayGigs = Object.values(gigs).filter((g) => g.data === key).sort(byGigDate);
    const parts = [];
    parts.push(`<h3 class="section-header">No Rio</h3>`);
    parts.push(here.length
      ? `<ul class="group list">${here.map((g) => {
        let note = `dia ${daysBetween(g.chegadaData, key) + 1}`;
        if (g.chegadaData === key) note = `chega${g.chegadaHora ? ` às ${g.chegadaHora}` : ""}`;
        else if (g.partidaData === key) note = `vai embora${g.partidaHora ? ` às ${g.partidaHora}` : ""}`;
        if (!g.confirmado) note += " (previsto)";
        return `<li><button class="cell cell-compact" type="button" data-guest="${esc(g.id)}">
          ${avatar(g, "avatar-small")}
          <span class="cell-main"><span class="cell-title">${esc(g.nome)}</span></span>
          <span class="cell-value">${esc(note)}</span>${CHEV}
        </button></li>`;
      }).join("")}</ul>`
      : `<p class="section-footer section-footer-top">Ninguém de fora no Rio neste dia.</p>`);
    parts.push(`<h3 class="section-header">Datas</h3>`);
    parts.push(gigGroup(dayGigs, "Nada marcado neste dia."));
    $("#day-body").innerHTML = parts.join("");
    $("#day-add").dataset.guest = here.length ? here[0].id : "";
  }
  dayModal.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.gig) { closeModal(dayModal); openGig(b.dataset.gig); }
    else if (b.dataset.guest && b.id !== "day-add") { closeModal(dayModal); openGuest(b.dataset.guest); }
    else if (b.id === "day-add") {
      const key = activeDayKey;
      closeModal(dayModal);
      openGig(null, { data: key, guestId: b.dataset.guest || undefined });
    }
  });

  /* ── folhas (modais) ───────────────────────────────────── */
  function openModal(m) {
    m.hidden = false;
    document.body.classList.add("modal-open");
    const card = m.querySelector(".sheet-card");
    if (card) card.scrollTop = 0;
  }
  function closeModal(m) {
    m.hidden = true;
    if (m === msgModal) msgState = null;
    if (m === dayModal) activeDayKey = null;
    if (m === venueModal) venueState = null;
    if (m === offerModal) offerGuestId = null;
    if (!document.querySelector(".sheet:not([hidden])")) document.body.classList.remove("modal-open");
  }
  document.querySelectorAll(".sheet").forEach((m) => {
    m.addEventListener("click", (e) => {
      if (e.target === m || e.target.closest("[data-modal-close]")) closeModal(m);
    });
  });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    const open = [...document.querySelectorAll(".sheet:not([hidden])")].pop();
    if (open) closeModal(open);
    else if (!panel.hidden) closeGuest();
  });
  $("#backdrop").addEventListener("click", closeGuest);

  /* ── abas e navegação ──────────────────────────────────── */
  const TABS = ["chegadas", "agenda", "casas"];
  const TAB_TITLES = { chegadas: "Chegadas", agenda: "Agenda", casas: "Casas" };
  const ADD_LABELS = { chegadas: "Receber alguém", agenda: "Nova data", casas: "Nova casa" };
  function setTab(tab) {
    currentTab = TABS.includes(tab) ? tab : "chegadas";
    document.querySelectorAll(".tabbar-btn").forEach((b) => {
      const on = b.dataset.tab === currentTab;
      b.classList.toggle("is-on", on);
      b.setAttribute("aria-selected", on ? "true" : "false");
    });
    TABS.forEach((t) => { $(`#view-${t}`).hidden = currentTab !== t; });
    $("#big-title").textContent = TAB_TITLES[currentTab];
    $("#small-title").textContent = TAB_TITLES[currentTab];
    $("#add-btn").setAttribute("aria-label", ADD_LABELS[currentTab]);
    try { history.replaceState(null, "", currentTab === "chegadas" ? location.pathname + location.search : `#${currentTab}`); } catch (err) {}
    window.scrollTo(0, 0);
  }
  document.querySelectorAll(".tabbar-btn").forEach((b) => b.addEventListener("click", () => setTab(b.dataset.tab)));

  $("#add-btn").addEventListener("click", () => {
    if (currentTab === "agenda") {
      openGig(null, {});
    } else if (currentTab === "casas") {
      openVenue(null);
    } else {
      openModal(newModal);
      setTimeout(() => $("#ng-nome").focus(), 60);
    }
  });

  document.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b || panel.contains(b) || b.closest(".sheet")) return;
    if (b.dataset.guest) openGuest(b.dataset.guest);
    else if (b.dataset.gig) openGig(b.dataset.gig);
    else if (b.dataset.day) openDay(b.dataset.day);
    else if (b.dataset.venue) openVenue(b.dataset.venue);
    else if (b.dataset.vkey) openVenue(null, b.dataset.vkey);
    else if (b.id === "shows-more") { benoExpanded = true; renderCasas(); }
  });

  $("#prev-month").addEventListener("click", () => moveMonth(-1));
  $("#next-month").addEventListener("click", () => moveMonth(1));
  $("#today-btn").addEventListener("click", () => {
    viewChosen = true;
    view = { year: today.getFullYear(), month: today.getMonth() + 1 };
    renderAgenda();
  });
  function moveMonth(n) {
    viewChosen = true;
    let { year, month } = view;
    month += n;
    if (month < 1) { month = 12; year--; }
    if (month > 12) { month = 1; year++; }
    view = { year, month };
    renderAgenda();
  }

  /* título grande que encolhe ao rolar, como no iPhone */
  const top = $("#top");
  const onScroll = () => top.classList.toggle("is-scrolled", window.scrollY > 36);
  window.addEventListener("scroll", onScroll, { passive: true });
  panel.addEventListener("scroll", () => panel.classList.toggle("is-scrolled", panel.scrollTop > 8), { passive: true });

  /* ── render geral ──────────────────────────────────────── */
  function renderAll() {
    renderBoard();
    renderNextGigs();
    renderAgenda();
    renderVenueViews();
    if (activeGuestId) renderGuestPanel();
    if (activeDayKey) renderDay();
  }

  function renderSync() {
    const dot = $("#sync-dot");
    dot.classList.toggle("is-on", cloudReady);
    dot.title = cloudReady ? "Sincronizado" : "Só neste aparelho";
  }

  /* relógio do Rio; vira o dia sozinho */
  function tick() {
    const now = new Date();
    try {
      $("#rio-clock").textContent = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit" }).format(now);
    } catch (err) {
      $("#rio-clock").textContent = `${pad2(now.getHours())}:${pad2(now.getMinutes())}`;
    }
    const k = keyFromDate(now);
    if (k !== todayKey) {
      today = now;
      todayKey = k;
      renderAll();
    }
  }

  let toastTimer = null;
  function showToast(msg) {
    const el = $("#toast");
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (el.hidden = true), 2600);
  }

  /* ── login e início ────────────────────────────────────── */
  function isUnlocked() {
    try { return localStorage.getItem(UNLOCK_KEY) === "1"; } catch (err) { return false; }
  }

  function startApp() {
    $("#login-gate").hidden = true;
    $("#countries").innerHTML = COUNTRY_LIST.map((c) => `<option value="${esc(c)}"></option>`).join("");
    loadLocal();
    rebuild();
    rebuildShows();
    tick();
    setInterval(tick, 20000);
    renderSync();
    renderAll();
    connectFirebase();
  }

  // o app de shows aberto em outra aba deste aparelho: atualiza na hora
  window.addEventListener("storage", (e) => {
    if (e.key !== "beno_negocia_data_v1" && e.key !== "dj_negocia_data_v1") return;
    rebuildShows();
    renderVenueViews();
  });

  setTab(location.hash.slice(1));
  if (isUnlocked()) startApp();
  else {
    $("#login-gate").hidden = false;
    $("#login-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const pw = $("#login-password").value;
      if (pw.trim().toLowerCase() === APP_PASSWORD) {
        try { localStorage.setItem(UNLOCK_KEY, "1"); } catch (err) {}
        startApp();
      } else {
        $("#login-error").hidden = false;
      }
    });
  }

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => navigator.serviceWorker.register("sw-chegadas.js", { scope: "./chegadas.html" }).catch(() => {}));
  }
})();
