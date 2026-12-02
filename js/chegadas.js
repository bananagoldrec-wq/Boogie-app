/* Chegadas · os DJs que eu recebo no Rio — lógica do app.
   Mesma base dos apps da Bela Ciavatta e da Banana Gold: grava na hora no
   aparelho e sincroniza pelo Firestore quando dá. Os registros moram na
   coleção pato_settings (veja HOST_COLLECTION) como "ch__<tipo>__<id>":
   - guests: quem vem (viagem, hospedagem, contato, checklist, notas);
   - gigs:   as datas de cada um no Rio (casa, dia, cachê, status);
   - config: o nome que assina as mensagens.
   Quem já vem no app (SEED_GUESTS) é a base; o que for editado vira um doc
   com o mesmo id por cima, e tirar da lista grava { deleted: true } pra
   ele não voltar. */

(() => {
  "use strict";

  /* BUILD tem que ser igual ao data-build do chegadas.html: suba os dois
     juntos com o ?v=. Se o HTML velho carregar o JS novo (cache),
     recarrega uma vez em vez de travar. */
  const BUILD = "3";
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
  const MONTH_BOARD = ["JAN", "FEV", "MAR", "ABR", "MAI", "JUN", "JUL", "AGO", "SET", "OUT", "NOV", "DEZ"];
  const WEEKDAY_SHORT = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
  const MONTH_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const WEEKDAY_EN = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  /* uma cor por pessoa — no quadro, na ficha e nas barras da agenda */
  const COLORS = ["#ff7a45", "#2bb3a3", "#b77cf2", "#f2c12e", "#4c8dff", "#ff5d8f", "#7bc043", "#e0904a"];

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

  /* Quem já vem no app: as primeiras chegadas (jan/fev 2027). Datas
     combinadas no WhatsApp em 25/11/2026, ainda sem passagem: ficam
     "previstas" até marcar "datas confirmadas" na ficha. */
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
    antonio: { nome: "Antônio Castro", quem: "amigo de Portugal", origem: "Portugal", previsao: "jan/fev 2027", pessoas: "1", cor: COLORS[2], ordem: 3 },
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
  };
  const isSeedGig = (id) => Object.prototype.hasOwnProperty.call(SEED_GIGS, id);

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
  const flagOf = (pais) => FLAGS[norm(pais)] || "🌍";

  /* ── estado ────────────────────────────────────────────── */
  let today = new Date();
  let todayKey = keyFromDate(today);
  let view = { year: today.getFullYear(), month: today.getMonth() + 1 };
  let viewChosen = false;
  const COLS = ["guests", "gigs", "config"];
  const emptyCols = () => ({ guests: {}, gigs: {}, config: {} });
  let stored = emptyCols();
  let pending = emptyCols();
  let guests = {};
  let gigs = {};
  let config = {};
  let currentTab = "chegadas";
  let activeGuestId = null;
  let activeGigId = null;
  let activeDayKey = null;
  let msgState = null;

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
  function addDays(key, n) {
    const dt = dateFromKey(key);
    dt.setDate(dt.getDate() + n);
    return keyFromDate(dt);
  }
  const isKey = (k) => /^\d{4}-\d{2}-\d{2}$/.test(k || "");
  function boardDate(key) {
    const dt = dateFromKey(key);
    return `${pad2(dt.getDate())} ${MONTH_BOARD[dt.getMonth()]}`;
  }
  function shortBr(key) {
    const dt = dateFromKey(key);
    return `${pad2(dt.getDate())}/${pad2(dt.getMonth() + 1)}`;
  }
  function longBr(key) {
    const dt = dateFromKey(key);
    return `${WEEKDAY_SHORT[dt.getDay()]}, ${shortBr(key)}`;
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
    if (!isKey(g.chegadaData)) return false;
    const end = isKey(g.partidaData) ? g.partidaData : g.chegadaData;
    return key >= g.chegadaData && key <= end;
  }

  /* status do quadro, como no aeroporto */
  function guestStatus(g) {
    if (!isKey(g.chegadaData)) {
      return { code: "tbc", label: "A CONFIRMAR", sub: g.previsao || "sem data" };
    }
    const until = daysBetween(todayKey, g.chegadaData);
    if (until > 0 && !g.confirmado) {
      return { code: "prev", label: "PREVISTO", sub: until === 1 ? "chega amanhã?" : `~${until} dias` };
    }
    if (until > 1) return { code: "ok", label: "CONFIRMADO", sub: `chega em ${until} dias` };
    if (until === 1) return { code: "ok", label: "CONFIRMADO", sub: "chega amanhã" };
    if (until === 0) return { code: "hoje", label: "CHEGA HOJE", sub: g.chegadaHora ? `às ${g.chegadaHora}` : "hoje" };
    const end = stayEnd(g);
    if (todayKey <= end || !isKey(g.partidaData)) {
      const day = -until + 1;
      if (isKey(g.partidaData)) {
        const total = daysBetween(g.chegadaData, g.partidaData) + 1;
        const left = daysBetween(todayKey, g.partidaData);
        return { code: "rio", label: "NO RIO", sub: left === 0 ? "vai embora hoje" : `dia ${day} de ${total}` };
      }
      return { code: "rio", label: "NO RIO", sub: `dia ${day}` };
    }
    return { code: "foi", label: "PARTIU", sub: `em ${shortBr(g.partidaData)}` };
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

  /* ── quadro de chegadas ─────────────────────────────────── */
  function renderBoard() {
    const list = $("#board-list");
    const arr = sortedGuests();
    if (!arr.length) {
      list.innerHTML = `<li class="board-empty">Ninguém chegando por enquanto.</li>`;
      return;
    }
    list.innerHTML = arr.map((g) => {
      const st = guestStatus(g);
      const gs = gigsOf(g.id);
      const fech = gs.filter(isClosed).length;
      const conv = gs.filter(isTalking).length;
      const ck = g.checklist || [];
      const done = ck.filter((c) => c.feito).length;
      const dated = isKey(g.chegadaData);
      const ap = g.confirmado ? "" : "~";
      const top = dated ? `${ap}${boardDate(g.chegadaData)}` : "— —";
      const bot = dated ? (isKey(g.partidaData) ? `→ ${ap}${boardDate(g.partidaData)}` : "") : (g.previsao || "").toUpperCase();
      const where = [g.cidade, g.origem].filter(Boolean).join(", ") || "de onde? preencher";
      const meta = [];
      if (fech) meta.push(`${fech} data${fech > 1 ? "s" : ""} fechada${fech > 1 ? "s" : ""}`);
      if (conv) meta.push(`${conv} em conversa`);
      if (!gs.length) meta.push("nenhuma data ainda");
      if (ck.length) meta.push(`checklist ${done}/${ck.length}`);
      return `<li><button class="board-row" type="button" data-guest="${esc(g.id)}" style="--c:${esc(g.cor || COLORS[0])}">
        <span class="br-date"><b>${esc(top)}</b><small>${esc(bot)}</small></span>
        <span class="br-who">
          <b>${esc(g.nome || "sem nome")}</b>
          <small><span class="br-flag">${flagOf(g.origem)}</span> ${esc(where)}</small>
          <span class="br-meta">${esc(meta.join(" · "))}</span>
        </span>
        <span class="br-status st-${st.code}"><b><i class="st-dot"></i>${esc(st.label)}</b><small>${esc(st.sub)}</small></span>
      </button></li>`;
    }).join("");
  }

  function gigRow(gig, opts = {}) {
    const g = guests[gig.guestId];
    const cor = g ? g.cor : "#888";
    const when = isKey(gig.data) ? `${longBr(gig.data)}${gig.hora ? ` · ${gig.hora}` : ""}` : "sem dia";
    const where = [gig.casa || "casa a definir", gig.bairro].filter(Boolean).join(" · ");
    const who = opts.hideGuest || !g ? "" : `<b class="gr-who">${esc(g.nome)}</b>`;
    return `<li><button class="gig-row st-${esc(gig.status || "sondando")}" type="button" data-gig="${esc(gig.id)}" style="--c:${esc(cor)}">
      <span class="gr-when">${esc(when)}</span>
      <span class="gr-main">${who}<span class="gr-where">${esc(where)}</span>${gig.cache ? `<span class="gr-cache">${esc(gig.cache)}</span>` : ""}</span>
      <span class="chip chip-${esc(gig.status || "sondando")}">${esc(GIG_STATUS_NAME[gig.status] || "Sondando")}</span>
    </button></li>`;
  }

  function renderNextGigs() {
    const box = $("#next-gigs");
    const arr = Object.values(gigs).filter((g) => g.status !== "caiu" && (!isKey(g.data) || g.data >= todayKey)).sort(byGigDate);
    if (!arr.length) {
      box.innerHTML = `<p class="empty">Nenhuma data ainda. Abre a ficha de alguém e toca em <b>+ Data</b> pra começar a bookar.</p>`;
      return;
    }
    box.innerHTML = `<ul class="gig-ul">${arr.map((g) => gigRow(g)).join("")}</ul>`;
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
    $("#month-label").textContent = `${MONTH_NAMES[month - 1]} ${year}`;

    const undated = sortedGuests().filter((g) => !isKey(g.chegadaData));
    $("#undated").innerHTML = undated.length
      ? `<span class="undated-label">Sem data de chegada:</span>${undated.map((g) => `<button class="name-chip" type="button" data-guest="${esc(g.id)}" style="--c:${esc(g.cor)}">${esc(g.nome)}${g.previsao ? ` <small>${esc(g.previsao)}</small>` : ""}</button>`).join("")}`
      : "";

    const first = new Date(year, month - 1, 1);
    const daysIn = new Date(year, month, 0).getDate();
    const lead = first.getDay();
    const all = Object.values(guests);
    const cells = [];
    for (let i = 0; i < lead; i++) cells.push(`<div class="cal-cell is-out"></div>`);
    for (let d = 1; d <= daysIn; d++) {
      const key = dateKey(year, month, d);
      const hol = holidayOn(key);
      const here = all.filter((g) => inTown(g, key));
      const dayGigs = Object.values(gigs).filter((g) => g.data === key && g.status !== "caiu").sort(byGigDate);
      const arrivals = all.filter((g) => g.chegadaData === key);
      const departures = all.filter((g) => isKey(g.partidaData) && g.partidaData === key);
      const cls = ["cal-cell"];
      if (key === todayKey) cls.push("is-today");
      if (hol) cls.push(hol === "Carnaval" ? "is-carnaval" : "is-holiday");
      const wd = dateFromKey(key).getDay();
      if (wd === 5 || wd === 6) cls.push("is-weekend");
      const marks = [
        ...arrivals.map((g) => `<span class="cal-mark" style="--c:${esc(g.cor)}" title="${esc(g.nome)} chega">✈︎↓</span>`),
        ...departures.map((g) => `<span class="cal-mark" style="--c:${esc(g.cor)}" title="${esc(g.nome)} vai embora">✈︎↑</span>`),
      ].join("");
      cells.push(`<button class="${cls.join(" ")}" type="button" data-day="${key}">
        <span class="cal-num">${d}${marks}</span>
        ${hol ? `<span class="cal-hol">${esc(hol)}</span>` : ""}
        <span class="cal-gigs">${dayGigs.map((g) => {
          const who = guests[g.guestId];
          return `<span class="cal-gig chip-${esc(g.status)}" style="--c:${esc(who ? who.cor : "#888")}">${esc(firstName(who ? who.nome : "?"))}${g.casa ? ` · ${esc(g.casa)}` : ""}</span>`;
        }).join("")}</span>
        <span class="cal-stays">${here.map((g) => `<i class="${g.confirmado ? "" : "is-prev"}" style="--c:${esc(g.cor)}" title="${esc(g.nome)} no Rio${g.confirmado ? "" : " (previsto)"}"></i>`).join("")}</span>
      </button>`);
    }
    while (cells.length % 7) cells.push(`<div class="cal-cell is-out"></div>`);
    $("#cal-grid").innerHTML = cells.join("");

    const monthStart = dateKey(year, month, 1), monthEnd = dateKey(year, month, daysIn);
    const visiting = all.filter((g) => isKey(g.chegadaData) && g.chegadaData <= monthEnd && stayEnd(g) >= monthStart);
    $("#cal-legend").innerHTML = visiting.length
      ? visiting.map((g) => `<button class="legend-item${g.confirmado ? "" : " is-prev"}" type="button" data-guest="${esc(g.id)}" style="--c:${esc(g.cor)}"><i></i>${esc(g.nome)} <small>${shortBr(g.chegadaData)}${isKey(g.partidaData) ? ` → ${shortBr(g.partidaData)}` : ""}${g.confirmado ? "" : " · previsto"}</small></button>`).join("")
      : `<span class="legend-empty">Ninguém no Rio neste mês (ainda).</span>`;

    const mg = Object.values(gigs).filter((g) => isKey(g.data) && g.data >= monthStart && g.data <= monthEnd).sort(byGigDate);
    $("#month-gigs").innerHTML = mg.length
      ? `<ul class="gig-ul">${mg.map((g) => gigRow(g)).join("")}</ul>`
      : `<p class="empty">Nenhuma data marcada em ${MONTH_NAMES[month - 1]}. Toca num dia pra marcar.</p>`;
  }

  /* ── ficha ──────────────────────────────────────────────── */
  const panel = $("#guest-panel");

  function openGuest(id) {
    if (!guests[id]) return;
    activeGuestId = id;
    panel.querySelectorAll("[data-f]").forEach((input) => {
      if (input.type === "checkbox") input.checked = !!guests[id][input.dataset.f];
      else input.value = guests[id][input.dataset.f] || "";
    });
    renderGuestPanel();
    panel.hidden = false;
    $("#backdrop").hidden = false;
    panel.scrollTop = 0;
    panel.querySelector(".panel-body").scrollTop = 0;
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
    $("#gp-head").style.setProperty("--c", g.cor || COLORS[0]);
    $("#gp-flag").textContent = flagOf(g.origem);
    const st = guestStatus(g);
    $("#gp-status").className = `gp-status st-${st.code}`;
    $("#gp-status").innerHTML = `<i class="st-dot"></i>${esc(st.label)} <small>${esc(st.sub)}</small>`;
    $("#gp-wa").disabled = !waDigits(g.whatsapp);
    $("#gp-ig").disabled = !igHandle(g.instagram);

    const gs = gigsOf(g.id);
    const fech = gs.filter(isClosed).length;
    $("#gp-gig-count").textContent = gs.length ? `${fech}/${gs.length} fechada${fech === 1 ? "" : "s"}` : "";
    $("#gp-gigs").innerHTML = gs.length
      ? gs.map((x) => gigRow(x, { hideGuest: true })).join("")
      : `<li class="empty">Nenhuma data ainda.</li>`;

    const ck = g.checklist || [];
    const done = ck.filter((c) => c.feito).length;
    $("#gp-check-count").textContent = ck.length ? `${done}/${ck.length}` : "";
    $("#gp-check-bar").firstElementChild.style.width = ck.length ? `${Math.round((done / ck.length) * 100)}%` : "0";
    $("#gp-check").innerHTML = ck.length
      ? ck.map((c) => `<li class="${c.feito ? "is-done" : ""}">
          <button class="ck-toggle" type="button" data-ck="${esc(c.id)}" aria-pressed="${c.feito ? "true" : "false"}"><i></i><span>${esc(c.t)}</span></button>
          <button class="ck-del" type="button" data-ck-del="${esc(c.id)}" aria-label="Tirar item">×</button>
        </li>`).join("")
      : `<li class="empty"><button class="link-btn" type="button" id="ck-template">+ usar checklist padrão</button></li>`;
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
    const extra = gs.length ? ` e as ${gs.length} data(s) dele(s)` : "";
    if (!confirm(`Tirar ${g.nome} da lista${extra}?`)) return;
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
      openMsg("pitch", g.id);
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

  /* ── data (gig) ─────────────────────────────────────────── */
  const gigModal = $("#gig-modal");
  let gigStatus = "sondando";

  function renderGigStatus() {
    $("#gg-status").innerHTML = GIG_STATUS.map((s) =>
      `<button type="button" class="seg-btn chip-${s.id}${s.id === gigStatus ? " is-on" : ""}" data-status="${s.id}" role="radio" aria-checked="${s.id === gigStatus}">${s.nome}</button>`).join("");
  }

  function openGig(id, preset = {}) {
    const gig = id ? gigs[id] : null;
    activeGigId = gig ? id : null;
    const sel = $("#gg-guest");
    sel.innerHTML = sortedGuests().map((g) => `<option value="${esc(g.id)}">${esc(g.nome)}</option>`).join("");
    const src = gig || { guestId: preset.guestId || (sortedGuests()[0] || {}).id, data: preset.data || "", status: "sondando" };
    sel.value = src.guestId || "";
    $("#gg-data").value = src.data || "";
    $("#gg-hora").value = src.hora || "";
    $("#gg-casa").value = src.casa || "";
    $("#gg-bairro").value = src.bairro || "";
    $("#gg-cache").value = src.cache || "";
    $("#gg-contato").value = src.contato || "";
    $("#gg-tel").value = src.telefone || "";
    $("#gg-obs").value = src.obs || "";
    gigStatus = src.status || "sondando";
    renderGigStatus();
    $("#gig-title").textContent = gig ? "Data" : "Nova data";
    $("#gg-delete").hidden = !gig;
    openModal(gigModal);
    if (!gig) setTimeout(() => (src.data ? $("#gg-casa") : $("#gg-data")).focus(), 60);
  }

  function readGigForm() {
    return {
      guestId: $("#gg-guest").value,
      data: $("#gg-data").value,
      hora: $("#gg-hora").value,
      casa: $("#gg-casa").value.trim(),
      bairro: $("#gg-bairro").value.trim(),
      cache: $("#gg-cache").value.trim(),
      contato: $("#gg-contato").value.trim(),
      telefone: $("#gg-tel").value.trim(),
      obs: $("#gg-obs").value.trim(),
      status: gigStatus,
    };
  }

  function saveGig(closeAfter = true) {
    const data = readGigForm();
    if (!data.guestId) { showToast("Escolhe quem toca."); return null; }
    if (!data.data && !data.casa) { showToast("Põe pelo menos o dia ou a casa."); return null; }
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

  $("#gg-status").addEventListener("click", (e) => {
    const b = e.target.closest("[data-status]");
    if (!b) return;
    gigStatus = b.dataset.status;
    renderGigStatus();
  });
  $("#gg-save").addEventListener("click", () => saveGig(true));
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
  function welcomeText(g) {
    const sign = hostName();
    const lines = [`Hey ${firstName(g.nome)}! 🌴`, "So happy to host you in Rio de Janeiro.", ""];
    const around = g.confirmado ? "" : "around ";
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

  // quem assina: o que foi gravado, ou Beno enquanto ninguém mudou
  const hostName = () => String(config.anfitriao != null ? config.anfitriao : "Beno").trim();

  const msgModal = $("#msg-modal");
  function openMsg(kind, guestId, extra = {}) {
    const g = guests[guestId];
    if (!g) return;
    msgState = { kind, guestId, ...extra };
    $("#msg-sign").value = hostName();
    fillMsg();
    if (kind === "welcome") {
      $("#msg-title").textContent = `Boas-vindas · ${g.nome}`;
      $("#msg-hint").textContent = waDigits(g.whatsapp)
        ? "Em inglês, com chegada, onde fica e as datas fechadas. Dá pra mexer no texto antes de mandar."
        : "Em inglês, com chegada, onde fica e as datas fechadas. Sem WhatsApp na ficha: o WhatsApp abre pra você escolher a conversa.";
    } else {
      $("#msg-title").textContent = `Oferecer ${g.nome}`;
      $("#msg-hint").textContent = waDigits(extra.phone)
        ? "Pra casa desta data. Dá pra mexer no texto antes de mandar."
        : "Pra mandar pras casas e festas. O WhatsApp abre pra você escolher a conversa. A bio e o link vêm da ficha.";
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
  });
  $("#msg-copy").addEventListener("click", async () => {
    const ta = $("#msg-text");
    try {
      await navigator.clipboard.writeText(ta.value);
    } catch (err) {
      ta.select();
      document.execCommand("copy");
    }
    showToast("Copiado.");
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
    $("#day-title").textContent = `${WEEKDAY_SHORT[dt.getDay()]}, ${dt.getDate()} de ${MONTH_NAMES[dt.getMonth()]}`;
    const hol = holidayOn(key);
    $("#day-sub").textContent = hol || "";
    const all = Object.values(guests);
    const here = all.filter((g) => inTown(g, key));
    const dayGigs = Object.values(gigs).filter((g) => g.data === key).sort(byGigDate);
    const parts = [];
    if (here.length) {
      parts.push(`<h3 class="sub-title">No Rio</h3><div class="day-guests">${here.map((g) => {
        let note = "";
        if (g.chegadaData === key) note = `chega${g.chegadaHora ? ` às ${g.chegadaHora}` : ""}`;
        else if (g.partidaData === key) note = `vai embora${g.partidaHora ? ` às ${g.partidaHora}` : ""}`;
        else note = `dia ${daysBetween(g.chegadaData, key) + 1}`;
        return `<button class="name-chip" type="button" data-guest="${esc(g.id)}" style="--c:${esc(g.cor)}">${esc(g.nome)} <small>${esc(note)}</small></button>`;
      }).join("")}</div>`);
    }
    parts.push(`<h3 class="sub-title">Datas</h3>`);
    parts.push(dayGigs.length
      ? `<ul class="gig-ul">${dayGigs.map((g) => gigRow(g)).join("")}</ul>`
      : `<p class="empty">Nada marcado neste dia.</p>`);
    $("#day-body").innerHTML = parts.join("");
    $("#day-add").dataset.guest = here.length ? here[0].id : "";
  }
  dayModal.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.gig) { closeModal(dayModal); openGig(b.dataset.gig); }
    else if (b.dataset.guest && b.id !== "day-add") { closeModal(dayModal); openGuest(b.dataset.guest); }
    else if (b.id === "day-add") {
      closeModal(dayModal);
      openGig(null, { data: activeDayKey, guestId: b.dataset.guest || undefined });
    }
  });

  /* ── modais ────────────────────────────────────────────── */
  function openModal(m) {
    m.hidden = false;
    document.body.classList.add("modal-open");
  }
  function closeModal(m) {
    m.hidden = true;
    if (m === msgModal) msgState = null;
    if (m === dayModal) activeDayKey = null;
    if (!document.querySelector(".modal:not([hidden])")) document.body.classList.remove("modal-open");
  }
  document.querySelectorAll(".modal").forEach((m) => {
    m.addEventListener("click", (e) => {
      if (e.target === m || e.target.closest("[data-modal-close]")) closeModal(m);
    });
  });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    const open = [...document.querySelectorAll(".modal:not([hidden])")].pop();
    if (open) closeModal(open);
    else if (!panel.hidden) closeGuest();
  });
  $("#backdrop").addEventListener("click", closeGuest);

  /* ── abas e navegação ──────────────────────────────────── */
  function setTab(tab) {
    currentTab = tab === "agenda" ? "agenda" : "chegadas";
    document.querySelectorAll(".tab").forEach((b) => b.classList.toggle("is-on", b.dataset.tab === currentTab));
    $("#view-chegadas").hidden = currentTab !== "chegadas";
    $("#view-agenda").hidden = currentTab !== "agenda";
    try { history.replaceState(null, "", currentTab === "agenda" ? "#agenda" : location.pathname + location.search); } catch (err) {}
  }
  document.querySelectorAll(".tab").forEach((b) => b.addEventListener("click", () => setTab(b.dataset.tab)));

  document.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b || panel.contains(b) || b.closest(".modal")) return;
    if (b.dataset.guest) openGuest(b.dataset.guest);
    else if (b.dataset.gig) openGig(b.dataset.gig);
    else if (b.dataset.day) openDay(b.dataset.day);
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

  $("#add-guest").addEventListener("submit", (e) => {
    e.preventDefault();
    const input = $("#ag-nome");
    const nome = input.value.trim();
    if (!nome) { input.focus(); return; }
    input.value = "";
    createGuest(nome);
  });

  /* ── render geral ──────────────────────────────────────── */
  function renderAll() {
    renderBoard();
    renderNextGigs();
    renderAgenda();
    if (activeGuestId) renderGuestPanel();
    if (activeDayKey) renderDay();
  }

  function renderSync() {
    const dot = $("#sync-dot");
    dot.classList.toggle("is-on", cloudReady);
    dot.title = cloudReady ? "Sincronizado" : "Só neste aparelho";
  }

  /* relógio do Rio, como no painel do aeroporto; vira o dia sozinho */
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

  /* título em letreiro de aeroporto: as letras giram até parar */
  function flapTitle() {
    const word = "CHEGADAS";
    const box = $("#flap-title");
    box.innerHTML = [...word].map(() => `<span class="flap"><b></b></span>`).join("");
    const tiles = [...box.querySelectorAll(".flap b")];
    const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) { tiles.forEach((t, i) => { t.textContent = word[i]; }); return; }
    const ABC = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    tiles.forEach((t, i) => {
      let n = 6 + i * 2;
      const spin = () => {
        if (n-- <= 0) { t.textContent = word[i]; t.parentElement.classList.add("is-set"); return; }
        t.textContent = ABC[Math.floor(Math.random() * ABC.length)];
        t.parentElement.classList.remove("flip");
        void t.offsetWidth;
        t.parentElement.classList.add("flip");
        setTimeout(spin, 55);
      };
      setTimeout(spin, 80 + i * 40);
    });
  }

  let toastTimer = null;
  function showToast(msg) {
    const el = $("#toast");
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (el.hidden = true), 3200);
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
    flapTitle();
    tick();
    setInterval(tick, 20000);
    renderSync();
    renderAll();
    connectFirebase();
  }

  setTab(location.hash === "#agenda" ? "agenda" : "chegadas");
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
