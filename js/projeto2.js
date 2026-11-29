/* CENAS DO CYCLES VISUAL — 16 SESSÕES, cada uma = um pattern do banco A do Cycles (A01–A16):
   1 Escada sem fim · 2 Bauhaus Orbital · 3 Infinite Microcosmos · 4 031 Impossible City ·
   5 032 Magnetic Ballet · 6 BENO — Festa Lá em Cima · 7 Portais ↔ Tear (um mundo só) · 8 Modulador ·
   9 Ballet Triádico · 10 Ponto e Linha · 11 Homenagem ao Quadrado · 12 Xadrez · 13 Blocos ·
   14 Círculo Cromático · 15 Jogo de Luzes · 16 Constelações.
   (Por dentro, as cenas guardam números próprios — ORDER diz qual é cada sessão; os ajustes salvos continuam.)
   Trocar de sessão manda Program Change pro Cycles (troca o pattern); o Cycles trocar de pattern
   (PCH OUT) troca a sessão. Tocando, a cena nova espera o pattern entrar de verdade.
   Todas usam os MESMOS sons (MIDI de cada trilha, Áudio, Música ou Demo): o motor
   (js/cycles.js) reconhece kick, baixo, hi-hat, caixa e chord e avisa aqui pelo evento
   "cycles:hit" com a força já entre 0 e 1.
   Só UMA cena existe por vez: ao trocar de aba, a anterior é encerrada com destroy()
   (o laço de animação dela é cancelado) e a nova é criada do zero. */
import { createEndlessClimb } from './endless-climb.js';
import { createBauhausOrbital } from './bauhaus-orbital-024.js';
import { createInfiniteMicrocosmos } from './infinite-microcosmos-030.js';
import { createImpossibleCity, createMagneticBallet } from './bauhaus-scenes.js';
import { createBenoRhythmic } from './beno-rhythmic.js';
import { createLightModulator } from './bauhaus-infinito.js';
import { createPortalLoom } from './portais-tear.js';
import { createTriadicBallet, createPointLine, createAlbersSquare, createBauhausChess, createBuildingBlocks, createColorCircle, createLightPlay, createConstellations } from './bauhaus-oficinas.js';

// cada cena: o canvas dela, como criar, e (se tiver) os controles de velocidade e perspectiva
const SCENES = {
  2: { canvas: 'canvas', make: createEndlessClimb, name: 'Escada sem fim' },
  3: { canvas: 'canvas3', make: createBauhausOrbital, name: 'Bauhaus Orbital' },
  4: { canvas: 'canvas4', make: createInfiniteMicrocosmos, name: 'Infinite Microcosmos',
    speed: [0.2, 3, 0.1, 1], persp: [150, 900, 10, 340], fmt: (v) => String(Math.round(v)) },
  5: { canvas: 'canvas5', make: createImpossibleCity, name: '031 · Impossible City',
    speed: [0.2, 3, 0.1, 1], persp: [0.5, 2.5, 0.05, 1], fmt: (v) => (+v).toFixed(2) + '×' },
  6: { canvas: 'canvas6', make: createMagneticBallet, name: '032 · Magnetic Ballet',
    speed: [0.2, 3, 0.1, 1], persp: [0.5, 2.5, 0.05, 1], fmt: (v) => (+v).toFixed(2) + '×' },
  // a 1ª faixa desta instalação é a INTENSIDADE (0–200%), não a velocidade
  7: { canvas: 'canvas7', make: createBenoRhythmic, name: 'BENO — Festa Lá em Cima',
    speed: [0, 2, 0.05, 1], speedLabel: 'Intensidade', speedFn: 'setIntensity', speedFmt: (v) => Math.round(v * 100) + '%',
    persp: [0.5, 2.5, 0.05, 1], fmt: (v) => (+v).toFixed(2) + '×', text: true },
  // Sessão 7: UM mundo só (Portais ↔ Tear, os dois mundos no canvas8 e canvas9), que atravessa de um
  // pro outro com a música — tudo dentro do pattern A07.
  8: { canvas: 'canvas8', make: () => makePT(0), group: 'pt', side: 0, name: 'Portais do Infinito ↔ Tear',
    speed: [0.2, 3, 0.1, 1], persp: [0.5, 2.5, 0.05, 1], fmt: (v) => (+v).toFixed(2) + '×' },
  10: { canvas: 'canvas10', make: createLightModulator, name: 'Modulador',
    speed: [0.2, 3, 0.1, 1], persp: [0.5, 2.5, 0.05, 1], fmt: (v) => (+v).toFixed(2) + '×' },
  // Sessões 9–16: as oficinas (js/bauhaus-oficinas.js)
  11: { canvas: 'canvas11', make: createTriadicBallet, name: 'Ballet Triádico (Schlemmer)', ...STD() },
  12: { canvas: 'canvas12', make: createPointLine, name: 'Ponto e Linha (Kandinsky)', ...STD() },
  13: { canvas: 'canvas13', make: createAlbersSquare, name: 'Homenagem ao Quadrado (Albers)', ...STD() },
  14: { canvas: 'canvas14', make: createBauhausChess, name: 'Xadrez (Hartwig)', ...STD() },
  15: { canvas: 'canvas15', make: createBuildingBlocks, name: 'Blocos (Alma Buscher)', ...STD() },
  16: { canvas: 'canvas16', make: createColorCircle, name: 'Círculo Cromático (Itten)', ...STD() },
  17: { canvas: 'canvas17', make: createLightPlay, name: 'Jogo de Luzes (Hirschfeld-Mack)', ...STD() },
  18: { canvas: 'canvas18', make: createConstellations, name: 'Constelações (Albers)', ...STD() },
};
function STD() { return { speed: [0.2, 3, 0.1, 1], persp: [0.5, 2.5, 0.05, 1], fmt: (v) => (+v).toFixed(2) + '×' }; }
// sessão (1–16) = posição em ORDER = pattern do Cycles (A01–A16 = Program Change 0–15)
const ORDER = [2, 3, 4, 5, 6, 7, 8, 10, 11, 12, 13, 14, 15, 16, 17, 18];
const FIRST = ORDER[0];
const sessionOf = (n) => ORDER.indexOf(n) + 1, programOf = (n) => ORDER.indexOf(n), sceneOfProgram = (pg) => ORDER[pg];
const nextOf = (n) => ORDER[(ORDER.indexOf(n) + 1) % ORDER.length];
const patLabel = (n) => 'A' + String(sessionOf(n)).padStart(2, '0');
let proj = 0, current = null;
const lsGet = (k, d) => { try { return localStorage.getItem(k) ?? d; } catch { return d; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch { /* sem armazenamento */ } };
function makePT(start) {
  heading = start;
  return createPortalLoom(document.getElementById('canvas8'), document.getElementById('canvas9'), {
    start, mode: lsGet('cv-morph-mode', 'auto'), hold: +lsGet('cv-morph-hold', 8),
    onSide: (sd) => { if (FM) FM.setScene(sd ? 9 : 8); }, // o perfil do painel FM segue o mundo que domina a tela
    onDepart: (sd) => storySend(sd), // começou a atravessar: o computador troca o pattern do Cycles (A07 ↔ o do Tear, no ⚙)
  });
}
// Sessão 7: a travessia leva a música junto. Indo pro Tear, o Cycles vai pro pattern do Tear (⚙, A08 de
// fábrica); voltando pros Portais, pro A07. Sem repetir o que a aba acabou de pedir.
let heading = 0; // pra onde a história da sessão 7 está indo (0 Portais, 1 Tear)
function storySend(sd) {
  heading = sd;
  const M = MIDI();
  if (!M) return;
  const o = M.opts();
  if (!(o.tear >= 0)) return; // "não troca": Portais e Tear no A07
  const pg = sd ? o.tear : programOf(8), last = sentLog[sentLog.length - 1];
  if (last && last.pg === pg && performance.now() - last.t < 3000) return;
  if (M.sendProgram(pg, true)) {
    sentLog.push({ pg, t: performance.now() }); if (sentLog.length > 12) sentLog.shift();
  }
}
// o pattern que chegou é o do Tear, com a sessão 7 no Tear: é a música da travessia, não a sessão 8
const tearPattern = (pg) => SCENES[proj] && SCENES[proj].group === 'pt' && heading === 1 && MIDI() && MIDI().opts().tear === pg;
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

// ---------- texto da instalação BENO (Auto: troca com a música · BENO · FESTA LÁ EM CIMA) ----------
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
    for (const k of Object.keys(SCENES)) { const c = document.getElementById(SCENES[k].canvas); if (c) c.hidden = +k !== n; }
    proj = n;
    document.body.classList.add('proj-2'); // rodapé dos projetos (luzes, reiniciar)
    document.body.dataset.scene = String(n);
    current = SCENES[n].make(document.getElementById(SCENES[n].canvas));
    if (FM) FM.setScene(n);
    if (SCENES[n].text && current.setText) { let tx = 'auto'; try { tx = localStorage.getItem('cv-beno-text') || 'auto'; } catch { /* idem */ } current.setText(tx); }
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
function askCycles(n) {
  const M = MIDI();
  if (!M) return 0;
  const pg = programOf(n);
  const done = (sent) => { if (sent) { sentLog.push({ pg, t: performance.now() }); if (sentLog.length > 12) sentLog.shift(); } return sent; };
  if (M.opts().send && !M.connected()) {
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
  const already = tearPattern(programOf(n)); // o Cycles já está nesse pattern (o Tear pediu): não há troca pra esperar
  if (n !== proj && sent && !already && o.wait && o.recv && M.playing() && M.echoSeen()) {
    clearQueue(); queued = n;
    tabs.forEach((b) => b.classList.toggle('queued', +b.dataset.p === n));
    const bar = 4 * 60000 / ((FM && FM.bpm()) || 120);
    queueTimer = setTimeout(() => {
      if (queued !== n) return;
      clearQueue(); setProject(n);
      M.note(`O Cycles não confirmou o pattern ${M.patName(programOf(n))} em 8 compassos — a cena trocou assim mesmo.`);
    }, 8 * bar);
    return;
  }
  clearQueue(); setProject(n);
}
// o Cycles trocou de pattern (Program Change que chegou): a sessão segue (só A01–A09 têm sessão)
window.addEventListener('cycles:program', (e) => {
  const pg = e.detail.program, n = sceneOfProgram(pg);
  if (!SCENES[n]) return;
  const last = sentLog[sentLog.length - 1];
  if (!e.detail.echo && last && last.pg !== pg && sentLog.some((x) => x.pg === pg && performance.now() - x.t < 4000)) return; // eco atrasado
  if (!queued && tearPattern(pg)) return; // a música do Tear entrou: a história continua na sessão 7
  if (queued) { clearQueue(); setProject(n); return; } // entrou o pattern pedido (ou trocaram no próprio Cycles)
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
// ---------- Portais ↔ Tear: quem conduz a travessia (Auto pela música · Portais · Tear) e a frase ----------
const morphBtns = document.querySelectorAll('#scn-morph button'), holdSel = document.getElementById('scn-hold');
function refreshMorph() {
  const md = current && current.getMode ? current.getMode() : null;
  morphBtns.forEach((b) => { const on = b.dataset.m === md; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
  if (holdSel && current && current.getHold) holdSel.value = String(current.getHold());
}
morphBtns.forEach((b) => b.addEventListener('click', () => {
  if (!current || !current.setMode) return;
  lsSet('cv-morph-mode', current.setMode(b.dataset.m)); refreshMorph();
}));
if (holdSel) holdSel.addEventListener('change', () => { if (current && current.setHold) { current.setHold(+holdSel.value); lsSet('cv-morph-hold', String(current.getHold())); } });
document.getElementById('btn-reset2').addEventListener('click', () => { if (current) current.reset(); });

document.addEventListener('keydown', (e) => {
  if (e.target.closest && e.target.closest('input,select,textarea')) return;
  const k = e.key.toLowerCase();
  if (k === 'p') goSession(nextOf(queued || proj)); // próxima sessão (funciona em tela cheia)
  else if (k === 'c' && current) current.reset();             // "limpar" = começar de novo
  else if (k === 't' && current && current.nextText) {         // BENO: Auto → BENO → FESTA LÁ EM CIMA
    const m = current.nextText(); try { localStorage.setItem('cv-beno-text', m); } catch { /* idem */ } refreshText();
  } else if (k === 't' && current && current.nextMode) {       // Portais ↔ Tear: Auto → Portais → Tear
    lsSet('cv-morph-mode', current.nextMode()); refreshMorph();
  }
});

let saved = FIRST;
try { saved = +localStorage.getItem('cv-proj') || FIRST; } catch { /* idem */ }
if (saved === 9) saved = 8; // o Tear agora mora dentro da sessão 7 (Portais ↔ Tear)
setProject(saved, false); // abrir o app não troca o pattern do Cycles (só a troca feita aqui manda)

// pra testar pelo console: a cena aberta (as outras não existem enquanto estão fechadas)
window.CyclesCena = () => current;
window.CyclesSessao = { go: (s) => goSession(ORDER[+s - 1]), current: () => sessionOf(proj), queued: () => (queued ? sessionOf(queued) : 0), order: ORDER };
for (const n of Object.keys(SCENES)) Object.defineProperty(window, 'CyclesProjeto' + n, { get: () => (proj === +n ? current : null), configurable: true });
