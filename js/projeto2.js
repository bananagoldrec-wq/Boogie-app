/* CENAS DO CYCLES VISUAL — 16 SESSÕES, cada uma = um pattern do banco A do Cycles (A01–A16):
   1 Escada ↔ Luzes · 2 Bauhaus Orbital · 3 Infinite Microcosmos · 4 031 Impossible City ·
   5 032 Magnetic Ballet · 6 BENO — Festa Lá em Cima · 7 Portais ↔ Tear · 8 Modulador ↔ Ponto e Linha ·
   9 Triádico ↔ Blocos · 10 Pavilhão · 11 Homenagem ao Quadrado · 12 Catedral · 13 Tubos ·
   14 Círculo Cromático · 15 Jardim · 16 Constelações.
   As sessões com "↔" são DOIS mundos que viram um só: a história atravessa de um pro outro com a
   música (js/cruzamento.js), e a travessia leva o Cycles pro pattern de cada mundo (o do segundo
   mundo se escolhe no ⚙).
   (Por dentro, as cenas guardam números próprios — ORDER diz qual é cada sessão; os ajustes salvos continuam.)
   Trocar de sessão manda Program Change pro Cycles (troca o pattern); o Cycles trocar de pattern
   (PCH OUT) troca a sessão. Tocando, a cena nova espera o pattern entrar de verdade.
   Todas usam os MESMOS sons (MIDI de cada trilha, Áudio, Música ou Demo): o motor
   (js/cycles.js) reconhece kick, baixo, hi-hat, caixa e chord e avisa aqui pelo evento
   "cycles:hit" com a força já entre 0 e 1.
   Só UMA cena existe por vez: ao trocar de aba, a anterior é encerrada com destroy()
   (o laço de animação dela é cancelado) e a nova é criada do zero. */
import { createBauhausOrbital } from './bauhaus-orbital-024.js';
import { createInfiniteMicrocosmos } from './infinite-microcosmos-030.js';
import { createImpossibleCity, createMagneticBallet } from './bauhaus-scenes.js';
import { createFestaPoster } from './festa-cartaz.js';
import { createPortalTunnel, createInfiniteLoom, createLightModulator } from './bauhaus-infinito.js';
import { createCrossing } from './cruzamento.js';
import { createTriadicBallet, createPointLine, createAlbersSquare, createBuildingBlocks, createColorCircle, createLightPlay } from './bauhaus-oficinas.js';
import { createBananaGold } from './banana-gold.js';
import { createBauhausStairs } from './escada-bauhaus.js';
import { createPavilion, createCathedral, createTubes, createKleeGarden } from './oficinas-novas.js';

// os mundos que se juntam: os dois canvases, os nomes (modos), a janela de cada sentido e o perfil do
// painel FM de cada mundo. O pattern do mundo A é o da própria sessão; o do B vem do ⚙ (pcB).
const Y = '#d9ad32', RD = '#b73528', BL = '#254b85';
const GROUPS = {
  el: { id: 19, a: ['canvas19', createBauhausStairs], b: ['canvas17', (c) => createLightPlay(c, { figure: true })],
    names: ['escada', 'luzes'], labels: ['Escada', 'Luzes'], win: [{ shape: 'circle', color: Y }, { shape: 'square', color: RD }], fm: [19, 17], legacy: [2, 17] },
  pt: { id: 8, a: ['canvas8', createPortalTunnel], b: ['canvas9', createInfiniteLoom],
    names: ['portais', 'tear'], labels: ['Portais', 'Tear'], win: [{ shape: 'circle', color: Y }, { shape: 'square', color: RD }], fm: [8, 9], legacy: [8, 9] },
  mp: { id: 10, a: ['canvas10', createLightModulator], b: ['canvas12', createPointLine],
    names: ['modulador', 'ponto'], labels: ['Modulador', 'Ponto e Linha'], win: [{ shape: 'circle', color: BL }, { shape: 'triangle', color: Y }], fm: [10, 12], legacy: [10, 12] },
  tb: { id: 11, a: ['canvas11', createTriadicBallet], b: ['canvas15', createBuildingBlocks],
    names: ['triadico', 'blocos'], labels: ['Triádico', 'Blocos'], win: [{ shape: 'triangle', color: RD }, { shape: 'square', color: BL }], fm: [11, 15], legacy: [11, 15] },
};
const XS = (name) => ({ speed: [0.2, 3, 0.1, 1], persp: [0.5, 2.5, 0.05, 1], fmt: (v) => (+v).toFixed(2) + '×', name });
// cada cena: o canvas dela, como criar, e (se tiver) os controles de velocidade e perspectiva
const SCENES = {
  19: { canvas: 'canvas19', make: () => makeGroup('el'), group: 'el', side: 0, ...XS('Escada ↔ Jogo de Luzes (Schlemmer, Hirschfeld-Mack)') },
  3: { canvas: 'canvas3', make: createBauhausOrbital, name: 'Bauhaus Orbital' },
  4: { canvas: 'canvas4', make: createInfiniteMicrocosmos, name: 'Infinite Microcosmos',
    speed: [0.2, 3, 0.1, 1], persp: [150, 900, 10, 340], fmt: (v) => String(Math.round(v)) },
  5: { canvas: 'canvas5', make: createImpossibleCity, ...XS('031 · Impossible City') },
  6: { canvas: 'canvas6', make: createMagneticBallet, ...XS('032 · Magnetic Ballet') },
  // a 1ª faixa desta instalação é a INTENSIDADE (0–200%), não a velocidade
  7: { canvas: 'canvas7', make: createFestaPoster, name: 'Festa Lá em Cima · 5 de Dezembro · Fortaleza',
    speed: [0, 2, 0.05, 1], speedLabel: 'Intensidade', speedFn: 'setIntensity', speedFmt: (v) => Math.round(v * 100) + '%',
    persp: [0.5, 2.5, 0.05, 1], fmt: (v) => (+v).toFixed(2) + '×', text: true,
    lineupKey: 'cv-festa-lineup', lineupHint: 'THALES, MARILIN (MG), BENO (RJ), TOMÉ, VICENTE DE CASTRO' },
  8: { canvas: 'canvas8', make: () => makeGroup('pt'), group: 'pt', side: 0, ...XS('Portais do Infinito ↔ Tear') },
  10: { canvas: 'canvas10', make: () => makeGroup('mp'), group: 'mp', side: 0, ...XS('Modulador ↔ Ponto e Linha (Moholy-Nagy, Kandinsky)') },
  11: { canvas: 'canvas11', make: () => makeGroup('tb'), group: 'tb', side: 0, ...XS('Ballet Triádico ↔ Blocos (Schlemmer, Alma Buscher)') },
  20: { canvas: 'canvas20', make: createPavilion, ...XS('Pavilhão (Mies van der Rohe)') },
  13: { canvas: 'canvas13', make: createAlbersSquare, ...XS('Homenagem ao Quadrado (Albers)') },
  21: { canvas: 'canvas21', make: createCathedral, ...XS('Catedral (Feininger)') },
  22: { canvas: 'canvas22', make: createTubes, ...XS('Tubos (Marcel Breuer)') },
  16: { canvas: 'canvas16', make: createColorCircle, ...XS('Círculo Cromático (Itten)') },
  23: { canvas: 'canvas23', make: createKleeGarden, ...XS('Jardim (Paul Klee)') },
  // sessão 16: o cartaz BANANA GOLD 03 ANOS, com o mesmo diagrama de sons da sessão 6
  18: { canvas: 'canvas18', make: createBananaGold, name: 'Banana Gold · 03 anos · 23 de Dezembro · Trauma RJ',
    speed: [0, 2, 0.05, 1], speedLabel: 'Intensidade', speedFn: 'setIntensity', speedFmt: (v) => Math.round(v * 100) + '%',
    persp: [0.5, 2.5, 0.05, 1], fmt: (v) => (+v).toFixed(2) + '×', text: true,
    lineupKey: 'cv-banana-lineup', lineupHint: 'MARY OLIVETTI, LYSIA b2b SEED SELECTOR, BENO b2b PEBO, PERPETTUO b2b BERANGER' },
};
// todo canvas de cena, inclusive o do segundo mundo das junções (escondidos quando a sessão não é deles)
const CANVASES = [...new Set([...Object.values(SCENES).map((s) => s.canvas), ...Object.values(GROUPS).map((g) => g.b[0])])];
// sessão (1–16) = posição em ORDER = pattern do Cycles (A01–A16 = Program Change 0–15)
const ORDER = [19, 3, 4, 5, 6, 7, 8, 10, 11, 20, 13, 21, 22, 16, 23, 18];
const FIRST = ORDER[0];
const sessionOf = (n) => ORDER.indexOf(n) + 1, programOf = (n) => ORDER.indexOf(n), sceneOfProgram = (pg) => ORDER[pg];
const nextOf = (n) => ORDER[(ORDER.indexOf(n) + 1) % ORDER.length];
const patLabel = (n) => 'A' + String(sessionOf(n)).padStart(2, '0');
let proj = 0, current = null;
const lsGet = (k, d) => { try { return localStorage.getItem(k) ?? d; } catch { return d; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch { /* sem armazenamento */ } };
// modo e frase de cada junção (a sessão 7 guarda nos nomes antigos)
const modeKey = (g) => (g === 'pt' ? 'cv-morph-mode' : 'cv-morph-mode-' + g), holdKey = (g) => (g === 'pt' ? 'cv-morph-hold' : 'cv-morph-hold-' + g);
const savedSide = (g) => (lsGet(modeKey(g), 'auto') === GROUPS[g].names[1] ? 1 : 0); // fixado no 2º mundo: a sessão abre nele
function makeGroup(g) {
  const G = GROUPS[g], start = savedSide(g);
  heading = start;
  return createCrossing(document.getElementById(G.a[0]), document.getElementById(G.b[0]), {
    makeA: G.a[1], makeB: G.b[1], names: G.names, win: G.win,
    start, mode: lsGet(modeKey(g), 'auto'), hold: +lsGet(holdKey(g), 8),
    onSide: (sd) => { if (FM) FM.setScene(G.fm[sd]); },   // o perfil do painel FM segue o mundo que domina a tela
    onDepart: (sd) => storySend(g, sd),                    // a história mudou de rumo: o computador troca o pattern do Cycles
  });
}
// A travessia leva a música junto: indo pro 2º mundo, o Cycles vai pro pattern dele (⚙); voltando,
// pro pattern da sessão. Sem repetir o que a aba acabou de pedir.
let heading = 0; // pra onde a história da junção aberta está indo (0 = 1º mundo, 1 = 2º)
const patB = (g) => { const M = MIDI(); const b = M ? M.opts().b : null; return b && Number.isInteger(b[g]) ? b[g] : -1; };
function storySend(g, sd) {
  heading = sd;
  const M = MIDI();
  if (!M || !(patB(g) >= 0)) return; // "não troca": os dois mundos no pattern da sessão
  const pg = sd ? patB(g) : programOf(GROUPS[g].id), last = sentLog[sentLog.length - 1];
  if (last && last.pg === pg && performance.now() - last.t < 3000) return;
  if (M.sendProgram(pg, true)) {
    sentLog.push({ pg, t: performance.now() }); if (sentLog.length > 12) sentLog.shift();
  }
}
// o pattern que chegou é o do 2º mundo, com a junção indo pra ele: é a música da travessia, não outra sessão
const worldBPattern = (pg) => { const g = SCENES[proj] && SCENES[proj].group; return !!g && heading === 1 && patB(g) === pg; };
// o pattern que a sessão pede ao abrir: o da sessão, ou o do 2º mundo se ela abre fixada nele
const openPattern = (n) => { const g = SCENES[n].group; return g && savedSide(g) === 1 && patB(g) >= 0 ? patB(g) : programOf(n); };
const scene = () => current;

// ---------- eventos dos instrumentos → hit() da cena aberta ----------
const lights = {};
document.querySelectorAll('#p2-lights span').forEach((el) => { lights[el.dataset.k] = el; });
const src = document.getElementById('p2-src');
const FM = window.CyclesFM;
function flash(type, source, grid) {
  const L = lights[type];
  if (L) { L.classList.add('on'); clearTimeout(L._t); L._t = setTimeout(() => L.classList.remove('on'), 90); }
  src.textContent = source === 'audio' ? (grid ? 'áudio + clock' : 'pelo áudio') : source === 'musica' ? 'pela música' : source === 'pad' ? 'teclas' : source === 'manual' ? 'teste manual' : 'pelo MIDI';
}
// MIDI, Demo, teclas e teste manual → motor FM → a cena aberta recebe o papel da MÁQUINA da pista,
// a força (0–1) e o contexto (knobs da pista com LFO, réplica de delay/reverb, duração da nota)
if (FM) FM.onHit((ctx) => {
  const V = current;
  if (!V) return;
  if (FM.bpm() && V.setBpm) V.setBpm(FM.bpm());
  V.hit(ctx.role, ctx.v, ctx);
  if (!ctx.replica) flash(ctx.role, ctx.src);
});
// troca de pattern (program change, se o Cycles mandar): a cena reorganiza a composição (sem reiniciar)
if (FM) FM.onMeta((m) => {
  if (m.kind === 'program' && current && current.pattern) current.pattern(m.program);
  else if ((m.kind === 'beat' || m.kind === 'transport') && current && current.clock) current.clock(m); // compassos do MIDI Clock
});
// ouvido de áudio e música analisada (sem pista): o papel vem do som, os knobs da pista daquela máquina
window.addEventListener('cycles:hit', (e) => {
  const V = current;
  if (!V) return;
  if (e.detail.bpm && V.setBpm) V.setBpm(e.detail.bpm); // movimento no andamento do Cycles
  const ctx = FM ? FM.contextForRole(e.detail.type, e.detail.amount, e.detail.source) : undefined;
  V.hit(e.detail.type, e.detail.amount, ctx);             // força normalizada (0–1)
  flash(e.detail.type, e.detail.source, e.detail.grid);
});

// ---------- luzes: de onde vem cada papel ----------
// "T3 MIDI" = a trilha 3 está mandando notas: o papel segue o MIDI dela (exato).
// "T3 · áudio" = essa trilha não manda notas: o papel vem do ouvido próprio.
// Clique na luz pra trocar a trilha daquele papel.
const NAMES = { kick: 'Kick', bass: 'Baixo', hat: 'Hi-hat', snare: 'Caixa', chord: 'Chord', perc: 'Perc' };
Object.keys(lights).forEach((k) => {
  const L = lights[k];
  L.innerHTML = `${NAMES[k] || k}<small></small>`;
  L.title = 'Clique pra trocar a trilha do Cycles que faz isso';
  L.addEventListener('click', () => {
    const api = window.CyclesP2;
    if (!api) return;
    const roles = api.chosen ? api.chosen() : api.roles();
    const taken = Object.keys(roles).filter((o) => o !== k).map((o) => roles[o]);
    const opts = [0, 1, 2, 3, 4, 5].filter((i) => !taken.includes(i)).concat(-1);
    const cur = opts.indexOf(roles[k]);
    api.setRole(k, opts[(cur + 1) % opts.length]);
    refreshLights();
  });
});
function refreshLights() {
  const api = window.CyclesP2;
  if (!api) return;
  const roles = { ...api.roles() }, live = api.live(), ouvido = api.audioOn(), auto = api.auto ? api.auto() : {};
  if (FM) roles.perc = FM.trackOfRole('perc'); // PERC não é papel do ⚙: é a pista com a máquina PERC
  Object.keys(lights).forEach((k) => {
    const tr = roles[k], sm = lights[k].querySelector('small');
    const midi = tr >= 0 && live[tr];
    // "auto": o ritmo do MIDI mostrou que esse som está nessa trilha (kick nos 4 tempos, caixa no 2 e 4)
    const txt = (midi ? `T${tr + 1} MIDI` : ouvido ? (tr >= 0 ? `T${tr + 1} · áudio` : 'áudio') : tr >= 0 ? `T${tr + 1}` : '—') + (auto[k] ? ' auto' : '');
    if (sm.textContent !== txt) sm.textContent = txt;
    lights[k].classList.toggle('miss', !midi && !ouvido);
  });
}
setInterval(refreshLights, 300);
refreshLights();

// ---------- controles: velocidade e perspectiva (por cena, guardados neste aparelho) ----------
const ctlName = document.getElementById('scn-name');
const ctlSpeedLbl = document.getElementById('scn-speed-lbl');
const speedFn = (n) => SCENES[n].speedFn || 'setSpeed';
const speedFmt = (n) => SCENES[n].speedFmt || ((v) => (+v).toFixed(1) + '×');
const ctlSpeed = document.getElementById('scn-speed'), ctlPersp = document.getElementById('scn-persp');
const outSpeed = document.querySelector('output[for="scn-speed"]'), outPersp = document.querySelector('output[for="scn-persp"]');
const key = (n, what) => `cv-${what}-${(SCENES[n] && SCENES[n].group) || n}`; // sessões do mesmo mundo dividem os ajustes
function readSaved(n, what, def) {
  try { const v = localStorage.getItem(key(n, what)) ?? (n === 4 ? localStorage.getItem(`cv-p4-${what}`) : null); if (v != null && Number.isFinite(+v)) return +v; } catch { /* sem armazenamento */ }
  return def;
}
function applyControls(n) {
  const cfg = SCENES[n];
  document.body.classList.toggle('has-ctl', !!cfg.speed);
  if (!cfg.speed || !current) return;
  if (ctlName) ctlName.textContent = `Sessão ${sessionOf(n)} · ${patLabel(n)} · ${cfg.name}`;
  refreshMorph();
  if (ctlSpeedLbl) ctlSpeedLbl.textContent = cfg.speedLabel || 'Velocidade';
  refreshText();
  const set = (el, out, range, what, fn, fmt) => {
    const [min, max, step, def] = range;
    el.min = min; el.max = max; el.step = step;
    el.value = clamp(readSaved(n, what, def), min, max);
    fn(+el.value); out.textContent = fmt(+el.value);
  };
  set(ctlSpeed, outSpeed, cfg.speed, 'speed', (v) => current[speedFn(n)](v), speedFmt(n));
  set(ctlPersp, outPersp, cfg.persp, 'persp', (v) => current.setPerspective(v), cfg.fmt);
}
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
if (ctlSpeed) ctlSpeed.addEventListener('input', () => {
  if (!current || !current[speedFn(proj)]) return;
  current[speedFn(proj)](+ctlSpeed.value); outSpeed.textContent = speedFmt(proj)(+ctlSpeed.value);
  try { localStorage.setItem(key(proj, 'speed'), ctlSpeed.value); } catch { /* idem */ }
});
if (ctlPersp) ctlPersp.addEventListener('input', () => {
  if (!current || !current.setPerspective) return;
  current.setPerspective(+ctlPersp.value); outPersp.textContent = SCENES[proj].fmt(+ctlPersp.value);
  try { localStorage.setItem(key(proj, 'persp'), ctlPersp.value); } catch { /* idem */ }
});

// ---------- o lineup dos cartazes (sessões 6 e 16), guardado neste aparelho, um por cartaz ----------
const msgIn = document.getElementById('scn-msg');
if (msgIn) msgIn.addEventListener('input', () => { if (current && current.setMessage && SCENES[proj] && SCENES[proj].lineupKey) { current.setMessage(msgIn.value); lsSet(SCENES[proj].lineupKey, msgIn.value); } });
// ---------- sessão 6: qual acorde aparece no teclado (o da música · o do SHAPE do Cycles) ----------
const textBtns = document.querySelectorAll('#scn-text button');
function refreshText() {
  const m = current && current.getText ? current.getText() : null;
  textBtns.forEach((b) => { const on = b.dataset.t === m; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
}
textBtns.forEach((b) => b.addEventListener('click', () => {
  if (!current || !current.setText) return;
  current.setText(b.dataset.t);
  try { localStorage.setItem('cv-beno-text', b.dataset.t); } catch { /* idem */ }
  refreshText();
}));

// ---------- abas ----------
const tabs = document.querySelectorAll('#seg-proj button');
function setProject(n, save = true) {
  n = SCENES[n] ? n : FIRST;
  const g = SCENES[n].group;
  if (n !== proj && g && current && SCENES[proj] && SCENES[proj].group === g) {
    current.toward(SCENES[n].side); // mesmo mundo: atravessa pra lá, sem recomeçar
    markActive(n, save);
    return;
  }
  if (n !== proj) {
    if (current) { try { current.destroy(); } catch (e) { console.error(e); } current = null; } // cancela o laço da cena anterior
    for (const id of CANVASES) { const c = document.getElementById(id); if (c) c.hidden = id !== SCENES[n].canvas; }
    proj = n;
    document.body.classList.add('proj-2'); // rodapé dos projetos (luzes, reiniciar)
    document.body.classList.toggle('morph', !!g); // os botões da travessia (Auto e os dois mundos) e a frase
    document.body.dataset.scene = String(n);
    current = SCENES[n].make(document.getElementById(SCENES[n].canvas));
    if (FM) FM.setScene(g ? GROUPS[g].fm[savedSide(g)] : n);
    if (SCENES[n].text && current.setText) { let tx = 'auto'; try { tx = localStorage.getItem('cv-beno-text') || 'auto'; } catch { /* idem */ } current.setText(tx); }
    if (SCENES[n].text && current.setMessage) {
      const m = lsGet(SCENES[n].lineupKey, null); if (m != null) current.setMessage(m);
      if (msgIn) { msgIn.value = current.getMessage(); msgIn.placeholder = SCENES[n].lineupHint || ''; }
    }
  }
  applyControls(n);
  tabs.forEach((b) => {
    const on = +b.dataset.p === proj;
    b.classList.toggle('on', on);
    b.setAttribute('aria-selected', on ? 'true' : 'false');
  });
  if (save) try { localStorage.setItem('cv-proj', String(proj)); } catch { /* sem armazenamento: tudo bem */ }
}

// ---------- sessões ↔ patterns do Cycles ----------
// Pedido do usuário (aba ou tecla P): manda o Program Change e troca a cena. Com o Cycles tocando e
// confirmando as trocas (PCH OUT), a cena espera: o Cycles só troca no fim do pattern atual, e a cena
// entra junto com a música (a aba pisca até lá). Sem confirmação em 8 compassos, troca mesmo assim.
const MIDI = () => window.CyclesMIDI;
let queued = 0, queueTimer = 0;
const sentLog = []; // [{ pg, t }] o que o app pediu (o eco atrasado de um pedido antigo não volta a cena)
function clearQueue() { queued = 0; clearTimeout(queueTimer); tabs.forEach((b) => b.classList.remove('queued')); }
// pede ao Cycles o pattern da sessão. Sem o MIDI conectado ainda, conecta (o clique na aba vale como
// permissão) e pede assim que abrir — trocar de sessão no computador sempre tenta trocar a música.
let triedConnect = false;
function askCycles(n) {
  const M = MIDI();
  if (!M) return 0;
  const pg = openPattern(n);
  const done = (sent) => { if (sent) { sentLog.push({ pg, t: performance.now() }); if (sentLog.length > 12) sentLog.shift(); } return sent; };
  if (M.opts().send && !M.connected() && !triedConnect) {   // uma tentativa por vez que o app abre (negado ou sem MIDI: não insiste)
    triedConnect = true;
    M.connect().then((ok) => { if (ok && (proj === n || queued === n)) done(M.sendProgram(pg)); });
    return 0;
  }
  return done(M.sendProgram(pg));
}
function goSession(n) {
  n = SCENES[n] ? n : FIRST;
  const M = MIDI(), o = M ? M.opts() : null;
  if (n === proj && !queued) return;
  const sent = askCycles(n);
  const already = worldBPattern(openPattern(n)); // o Cycles já está nesse pattern (a travessia pediu): não há troca pra esperar
  if (n !== proj && sent && !already && o.wait && o.recv && M.playing() && M.echoSeen()) {
    clearQueue(); queued = n;
    tabs.forEach((b) => b.classList.toggle('queued', +b.dataset.p === n));
    const bar = 4 * 60000 / ((FM && FM.bpm()) || 120);
    queueTimer = setTimeout(() => {
      if (queued !== n) return;
      clearQueue(); setProject(n);
      M.note(`O Cycles não confirmou o pattern ${M.patName(openPattern(n))} em 8 compassos — a cena trocou assim mesmo.`);
    }, 8 * bar);
    return;
  }
  clearQueue(); setProject(n);
}
// o Cycles trocou de pattern (Program Change que chegou): a sessão segue (só A01–A09 têm sessão)
window.addEventListener('cycles:program', (e) => {
  const pg = e.detail.program, last = sentLog[sentLog.length - 1];
  if (!e.detail.echo && last && last.pg !== pg && sentLog.some((x) => x.pg === pg && performance.now() - x.t < 4000)) return; // eco atrasado
  if (queued && openPattern(queued) === pg) { const q = queued; clearQueue(); setProject(q); return; } // entrou o pattern pedido
  if (!queued && worldBPattern(pg)) return; // a música do 2º mundo entrou: a história continua na junção
  const n = sceneOfProgram(pg);
  if (!SCENES[n]) return;
  if (queued) { clearQueue(); setProject(n); return; } // trocaram no próprio Cycles
  if (n !== proj) setProject(n);
});
tabs.forEach((b) => b.addEventListener('click', () => goSession(+b.dataset.p)));
// a sessão acesa muda sem recriar a cena (Portais ↔ Tear: a história atravessou, ou a aba do mesmo mundo)
function markActive(n, save = true) {
  if (!SCENES[n] || n === proj) return;
  proj = n;
  document.body.dataset.scene = String(n);
  if (FM) FM.setScene(n);
  if (ctlName) ctlName.textContent = `Sessão ${sessionOf(n)} · ${patLabel(n)} · ${SCENES[n].name}`;
  tabs.forEach((b) => { const on = +b.dataset.p === proj; b.classList.toggle('on', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); });
  if (save) lsSet('cv-proj', String(proj));
}
// ---------- junções: quem conduz a travessia (Auto pela música · 1º mundo · 2º mundo) e a frase ----------
const morphBtns = document.querySelectorAll('#scn-morph button'), holdSel = document.getElementById('scn-hold');
const grp = () => (SCENES[proj] && SCENES[proj].group) || null;
function refreshMorph() {
  const g = grp(), md = current && current.getMode ? current.getMode() : null;
  if (g) {
    const G = GROUPS[g];
    // os botões levam o nome dos dois mundos desta sessão
    [1, 2].forEach((i) => { const b = morphBtns[i]; if (!b) return; b.dataset.m = G.names[i - 1]; b.textContent = G.labels[i - 1]; b.title = `Atravessa pro ${G.labels[i - 1]} e fica lá`; });
    const box = document.getElementById('scn-morph'); if (box) box.setAttribute('aria-label', `${G.labels[0]} ↔ ${G.labels[1]}: quem conduz a travessia (tecla T)`);
  }
  morphBtns.forEach((b) => { const on = b.dataset.m === md; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
  if (holdSel && current && current.getHold) holdSel.value = String(current.getHold());
}
morphBtns.forEach((b) => b.addEventListener('click', () => {
  const g = grp(); if (!g || !current || !current.setMode) return;
  lsSet(modeKey(g), current.setMode(b.dataset.m)); refreshMorph();
}));
if (holdSel) holdSel.addEventListener('change', () => { const g = grp(); if (g && current && current.setHold) { current.setHold(+holdSel.value); lsSet(holdKey(g), String(current.getHold())); } });
document.getElementById('btn-reset2').addEventListener('click', () => { if (current) current.reset(); });

document.addEventListener('keydown', (e) => {
  if (e.target.closest && e.target.closest('input,select,textarea')) return;
  const k = e.key.toLowerCase();
  if (k === 'p') goSession(nextOf(queued || proj)); // próxima sessão (funciona em tela cheia)
  else if (k === 'c' && current) current.reset();             // "limpar" = começar de novo
  else if (k === 't' && current && current.nextText) {         // sessão 6: acorde da música ↔ do SHAPE
    const m = current.nextText(); try { localStorage.setItem('cv-beno-text', m); } catch { /* idem */ } refreshText();
  } else if (k === 't' && current && current.nextMode && grp()) { // junções: Auto → 1º mundo → 2º mundo
    lsSet(modeKey(grp()), current.nextMode()); refreshMorph();
  }
});

let saved = FIRST;
try { saved = +localStorage.getItem('cv-proj') || FIRST; } catch { /* idem */ }
// sessões que viraram parte de outra (ou saíram): abre na sessão que ficou com elas
saved = { 2: 19, 9: 8, 12: 10, 14: 21, 15: 11, 17: 19 }[saved] || saved;
setProject(saved, false); // abrir o app não troca o pattern do Cycles (só a troca feita aqui manda)

// pra testar pelo console: a cena aberta (as outras não existem enquanto estão fechadas)
window.CyclesCena = () => current;
window.CyclesSessao = { go: (s) => goSession(ORDER[+s - 1]), current: () => sessionOf(proj), queued: () => (queued ? sessionOf(queued) : 0), order: ORDER };
for (const n of Object.keys(SCENES)) Object.defineProperty(window, 'CyclesProjeto' + n, { get: () => (proj === +n ? current : null), configurable: true });
