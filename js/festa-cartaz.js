/* SESSÃO 6 — FESTA LÁ EM CIMA · 5 DE DEZEMBRO · FORTALEZA: o cartaz que se monta com a música.

   Referência: o cartaz dos 5 anos da Festa Lá em Cima (fora da estética Bauhaus das outras sessões):
   risografia — fundo laranja, tinta quase preta, creme, amarelo, verde, azul-violeta, granulado.

   COMEÇA SÓ COM O FUNDO. Cada som que entra traz uma parte, aos poucos; um som calado uns 4 compassos
   leva a parte dele embora (de trás pra frente), e ela volta quando o som volta. Tudo flui: as letras
   sobem como tinta no papel e depois respiram; as linhas são pinceladas que se desenham e seguem
   correndo; as teclas deslizam e uma onda lenta passa por elas; a moldura é um traço à mão; uma tinta
   se dissolve na outra; nada pisca, nada pula de desenho animado.
   3D NO MOVIMENTO: uma câmera balança devagar e tudo que tem volume acompanha — as letras do título
   têm profundidade (na 2ª tinta), entram virando de lado e um giro lento passa pela palavra; FORTALEZA
   é de bloco e vira com a inclinação da onda; cada letra do "05 anos" entra girando como moeda e o selo
   vira com a órbita; os teclados são tábuas em perspectiva com teclas de verdade (altura, afundam, a
   onda sobe e desce por elas) e giram um pouco a cada acorde; as ondas viram relevo (chão e teto
   sumindo no horizonte); os pedaços do quadro viram em 3D quando ele se abre.
   - KICK   o título, uma letra por batida (BENO; FESTA LÁ EM CIMA enquanto o acorde toca — as letras
            viram como placas na troca). Montado, o kick incha as letras com suavidade e toca o teclado
            amarelo. COLOR o jeito da letra (chapada, contorno, impressão dupla, listrada, pontilhada) ·
            SHAPE o gesto (cresce, estica, inclina, onda, escorre) · SWEEP de onde vem a onda · CONTOUR
            ondulação · DISTORTION letras fatiadas · DECAY quanto dura · FORTALEZA sobe, letra a letra
   - TONE   as linhas onduladas (verdes embaixo, azuis em cima), uma por nota; com 8, FORTALEZA entra
            letra por letra, boiando nelas; o "05 anos" gira e orbita. COLOR sentido · SHAPE forma da
            onda · SWEEP de onde a linha se desenha (e a órbita) · CONTOUR maciez · DISTORTION tremor ·
            DECAY quanto dura
   - CHORD  os teclados de piano, algumas teclas por acorde (o amarelo, depois o creme); toca o
            acorde; troca BENO → FESTA LÁ EM CIMA e solta cópias do título que se afastam e somem.
            COLOR tinta das teclas e arranjo das cópias · SHAPE quantas teclas e cópias · SWEEP de onde
            a tecla entra · CONTOUR maciez · DISTORTION teclas tortas · DECAY quanto a tecla fica afundada
   - SNARE  a moldura, um lado por batida, e depois o papel creme; com o quadro pronto, a cada 2 compassos a
            caixa troca a tinta (uma se dissolve na outra) e o quadro se abre em pedaços que voltam
            devagar; nas outras batidas, as placas de tinta escorregam de leve. COLOR cor
            do fio / qual paleta · SHAPE espessura / quantos pedaços · SWEEP por onde começa / pra onde
            vão · CONTOUR traço ondulado / abertura · DISTORTION tremor da mão / desregistro · DECAY
            velocidade / quanto dura
   - METAL  o granulado e o texto, letra a letra como tinta: 5 DE DEZEMBRO e a mensagem (campo no
            rodapé); e uma poeira leve. COLOR (ponto, quadrado, triângulo, agulha, cruz) · SHAPE porte ·
            SWEEP (abre, sobe, de lado, espiral, vem pra frente) · CONTOUR vibração · DISTORTION
            dispersão · DECAY vida
   - PERC   o "05 anos", letra por letra; depois, manchas de tinta que florescem e somem
   Delay/reverb: as mesmas coisas, mais fracas (não montam nada). LFO: posição, giro, escala,
   inclinação, ondas, cor, gravidade, teclas, espaçamento, granulado.

   API: hit · reset · destroy · state · clock · setText/getText/nextText · setHoldBars ·
        setIntensity (0–2) · setPerspective (0.5–2.5: profundidade das tintas e das ondas) · setBpm ·
        setMessage/getMessage                                                                   */
import { createStage } from './bauhaus-scenes.js';

const TAU = Math.PI * 2;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const now = () => performance.now() / 1000;
const FM = () => (typeof window !== 'undefined' ? window.CyclesFM : null);
const NEU = { color: 0, shape: 0, sweep: 0, contour: 0, decay: 0.5, pitch: 0, pan: 0, level: 0.8, dist: 0, punch: 0, gate: 0 };
const PR = (role) => (FM() ? FM().role(role) : NEU);
const st5 = (v) => (FM() ? FM().step5(v) : clamp(Math.round(v * 4), 0, 4));
const ANC = (v, st) => (FM() ? FM().anchors(v, st) : st[2]);
const VIS0 = { pos: 0, rot: 0, scale: 0, geom: 0, persp: 0, hue: 0, gravity: 0, magnet: 0, artic: 0, frag: 0 };
const VIS = () => (FM() ? FM().visAll() : VIS0);
const R = () => Math.random();
const ex = (k, dt) => 1 - Math.exp(-dt * k);
const smooth = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };                 // entra e sai devagar
const soft = (k) => { k = clamp(k, 0, 1); return 0.5 - 0.5 * Math.cos(k * Math.PI); };
const TITLE = '"Anton", Impact, "Haettenschweiler", "Arial Narrow", sans-serif', SCRIPT = '"Shrikhand", "Cooper Black", Georgia, serif';

// placas de tinta (risografia): fundo, tinta, creme, amarelo, verde, azul, 2ª tinta (desregistro)
const PALS = [
  { name: 'cartaz', bg: '#dc5a3c', ink: '#2b291f', cream: '#efe5c6', yel: '#f2d44c', grn: '#4f8b5b', blu: '#5b5fae', p2: '#2f6d8f' },
  { name: 'noite', bg: '#2d2f6b', ink: '#f2d44c', cream: '#efe5c6', yel: '#f08a4b', grn: '#3e9c7a', blu: '#dc5a3c', p2: '#e0517a' },
  { name: 'mato', bg: '#4f8b5b', ink: '#22261c', cream: '#f1e8cc', yel: '#f2d44c', grn: '#dc5a3c', blu: '#5b5fae', p2: '#c7473a' },
  { name: 'sol', bg: '#f2c64a', ink: '#2b291f', cream: '#f4ecd2', yel: '#dc5a3c', grn: '#4f8b5b', blu: '#5b5fae', p2: '#dc5a3c' },
  { name: 'rosa', bg: '#ef7a9e', ink: '#24275f', cream: '#fff1dc', yel: '#ffd84a', grn: '#00957f', blu: '#24275f', p2: '#00957f' },
  { name: 'tinta', bg: '#22211c', ink: '#efe5c6', cream: '#efe5c6', yel: '#f2d44c', grn: '#4f8b5b', blu: '#5b5fae', p2: '#dc5a3c' },
];
const PKEYS = ['bg', 'ink', 'cream', 'yel', 'grn', 'blu', 'p2'];
const LIGHTP = [0, 2, 3, 4], DARKP = [1, 5];
const WORDS = ['BENO', 'FESTA LÁ EM CIMA'];
const hex2 = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const mixHex = (a, b, k) => { const A = hex2(a), B = hex2(b); return '#' + A.map((x, i) => Math.round(x + (B[i] - x) * k).toString(16).padStart(2, '0')).join(''); };
const lum = (h) => { const n = hex2(h); return (n[0] * 0.3 + n[1] * 0.59 + n[2] * 0.11) / 255; };
const dark = (P) => (lum(P.ink) > 0.5 ? P.bg : P.ink);   // contorno sempre escuro
const NG = 11, NB = 14, NL = 2 * Math.max(NG, NB), NY = 20, NC = 15, NK = NY + NC, FORT = 'FORTALEZA', ANOS = '05 anos';

// uma parte que se monta: n unidades visíveis, quando cada uma entrou e quando saiu
function units(max) { return { n: 0, max, inT: new Float32Array(max).fill(-9), outT: new Float32Array(max).fill(-9) }; }
const add = (U, t) => { if (U.n >= U.max) return false; U.inT[U.n] = t; U.n++; return true; };
const remove = (U, t) => { if (U.n <= 0) return false; U.n--; U.outT[U.n] = t; return true; };
// quanto da unidade i aparece agora (entrada: 0 → 1 em dur; saída: 1 → 0 em 0,6 s), já suavizado
const shown = (U, i, t, dur = 0.9) => smooth(i < U.n ? (t - U.inT[i]) / dur : 1 - (t - U.outT[i]) / 0.6);
const isOut = (U, i) => i >= U.n;

export function createFestaPoster(canvas, opts = {}) {
  // ---------- texturas (feitas uma vez) ----------
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const grain = mk(180, 180);
  { const g = grain.getContext('2d'); for (let i = 0; i < 2600; i++) { g.fillStyle = R() < 0.65 ? 'rgba(20,16,10,0.16)' : 'rgba(255,248,230,0.13)'; const s = R() < 0.85 ? 1 : 2; g.fillRect((R() * 180) | 0, (R() * 180) | 0, s, s); } }
  const speck = mk(96, 14);
  { const g = speck.getContext('2d'); g.fillStyle = '#f5efe0'; g.fillRect(0, 0, 96, 14); g.fillStyle = '#1c1a15'; for (let i = 0; i < 640; i++) g.fillRect((R() * 96) | 0, (R() * 14) | 0, R() < 0.7 ? 1 : 2, R() < 0.7 ? 1 : 2); }
  const pats = new Map();      // letra listrada / pontilhada, por cor
  function fillPat(kind, col, ctx) {
    const key = kind + col; if (pats.has(key)) return pats.get(key);
    if (pats.size > 48) pats.clear();
    const c = mk(8, 8), g = c.getContext('2d'); g.fillStyle = col;
    if (kind === 'stripe') { g.fillRect(0, 0, 8, 4); } else { g.beginPath(); g.arc(4, 4, 2.4, 0, TAU); g.fill(); }
    const p = ctx.createPattern(c, 'repeat'); pats.set(key, p); return p;
  }
  let fontsOK = false;
  if (document.fonts && document.fonts.load) Promise.all([document.fonts.load('80px "Anton"'), document.fonts.load('80px "Shrikhand"')]).then(() => { fontsOK = true; metrics.clear(); }).catch(() => {});

  // ---------- estado ----------
  let pal, palT, palLife, word, prevWord, flipT, mode = opts.start === 'festa' ? 'festa' : 'auto', holdBars = 2, msg = opts.message || '5 anos de festa · vem dançar com a gente';
  let intensity = 1, persp = 1, bpm = null, lastChordT, chordLive, lastClockT, pendingSwitch, counts;
  let tStyle, dType, shocks, press, curKey, keyCol, keyFrom, keySoft, keyTiltA, pressLife, ghostT, ghostLife, ghostLay, ghostN, ghostSw, ghostSk;
  let waveA, waveAT, waveShape, waveDir, wavePh, waveTrem, waveK, lineFrom, lineSoft, orb, orbMode, orbDir, orbAng, orbK, bx, by, bvx, bvy, btrem;
  let snPost = 0, frameCol, frameW, frameStart, frameWave, frameJit, frameDur, frags, fragN, fragDir, fragForce, fragT, fragLife, misreg, misregT, fortJ, grainL;
  let TT, LI, FO, KE, FR, TX, BA, last, leaveT, curPal, palFrom, palMixT, palShown;
  // a câmera 3D: balança devagar; E3 = pra onde vai a profundidade na tela (o volume das letras e das teclas)
  let camYaw = 0, camPitch = 0, kbTurn = 0, kbTurnT = 0;
  const E3 = { x: 0.45, y: 0.55 };
  const PT = Array.from({ length: 120 }, () => ({ on: false }));
  const BL = Array.from({ length: 8 }, () => ({ on: false }));     // manchas de tinta (perc)
  const sideOf = [0, 1, 2, 3];   // qual lado do quadro cada pedaço da moldura desenha (na ordem em que entrou)

  function reset() {
    pal = 0; palT = -9; palLife = 1e9; word = mode === 'festa' ? 1 : 0; prevWord = word; flipT = -9; lastChordT = -99; chordLive = false; lastClockT = -9; pendingSwitch = false;
    counts = { kicks: 0, basses: 0, hats: 0, snares: 0, percs: 0, chords: 0, echoes: 0, flips: 0, notes: 0, colors: 0 };
    tStyle = 0; dType = 0; shocks = []; press = new Float32Array(NK).fill(-9); curKey = 0; keyCol = new Uint8Array(NK); keyFrom = 0; keySoft = 0; keyTiltA = new Float32Array(NK); pressLife = 0.6;
    ghostT = -9; ghostLife = 1; ghostLay = 0; ghostN = 0; ghostSw = 0; ghostSk = 0;
    waveA = 1; waveAT = 1; waveShape = 0; waveDir = 1; wavePh = 0; waveTrem = 0; waveK = 1; lineFrom = 0; lineSoft = 0; orb = 0; orbMode = 0; orbDir = 1; orbAng = 0; orbK = 6; bx = 0; by = 0; bvx = 0; bvy = 0; btrem = 0;
    frameCol = 0; frameW = 1; frameStart = 0; frameWave = 0; frameJit = 0; frameDur = 0.9; frags = []; kbTurn = 0; kbTurnT = 0; fragN = 0; fragDir = 0; fragForce = 0; fragT = -9; fragLife = 1; misreg = 0; misregT = 0; snPost = 0;
    fortJ = new Float32Array(9).fill(-9); grainL = 0;
    TT = units(16); LI = units(NL); FO = units(9); KE = units(NK); FR = units(5); TX = { n: 0, at: [], out: [] }; BA = units(6);
    last = { kick: -99, bass: -99, chord: -99, snare: -99, hat: -99, perc: -99 }; leaveT = { kick: 0, bass: 0, chord: 0, snare: 0, hat: 0, perc: 0 };
    curPal = PALS[0]; palFrom = PALS[0]; palMixT = -9; palShown = 0;
    for (const p of PT) p.on = false; for (const b of BL) b.on = false;
  }

  // ---------- tempo da música (pra BENO ↔ FESTA e pra saída das partes) ----------
  const beatLen = () => 60 / (bpm || (FM() && FM().bpm()) || 120);
  function chordHeld(t) {
    const fm = FM();
    if (fm && fm.trackOfRole) { const tr = fm.trackOfRole('chord'); if (tr >= 0 && fm.tracks[tr] && fm.tracks[tr].gateOpen && t - lastChordT < 30) return true; }
    return t - lastChordT < holdBars * 4 * beatLen();
  }
  function setWord(i) { if (i === word) return; prevWord = word; word = i; flipT = now(); counts.flips++; }
  function clock(m) {
    if (!m) return;
    if (m.kind === 'transport' && m.state === 'start') { lastClockT = now(); return; }
    if (m.kind !== 'beat') return;
    lastClockT = now();
    if (m.inBar === 0 && pendingSwitch && mode === 'auto') { pendingSwitch = false; if (word === 1 && !chordHeld(now())) setWord(0); }
  }
  const textAll = () => '5 DE DEZEMBRO\n' + msg.toUpperCase();

  // ---------- instrumentos: cada um traz a sua parte ----------
  function kick(v, c) {
    const t = now(); counts.kicks++; last.kick = t;
    tStyle = st5(c.color); dType = st5(c.shape);
    if (TT.n < WORDS[word].replace(/ /g, '').length) add(TT, t);               // uma letra por batida
    else { shocks.push({ t0: t, v: (0.5 + 0.5 * v) * intensity, dir: st5(c.sweep), el: c.contour, life: ANC(c.decay, [0.25, 0.45, 0.8, 1.4, 2.4]), frag: c.dist }); if (shocks.length > 6) shocks.shift(); }
    if (KE.n) { press[curKey % Math.min(KE.n, NY)] = t; curKey += 1 + (c.sweep > 0.6 ? 2 : 0); counts.notes++; }
    if (FO.n) fortJ[counts.kicks % FO.n] = t;
  }
  function bass(v, c) {
    const t = now(); counts.basses++; last.bass = t;
    lineFrom = st5(c.sweep); lineSoft = c.contour;
    add(LI, t);                                                                 // uma linha por nota
    if (LI.n >= 8) add(FO, t);                                                  // com as ondas formadas, FORTALEZA
    waveAT = Math.min(2.6, waveAT + (0.4 + 0.6 * v) * intensity); waveShape = st5(c.shape); waveDir = c.color > 0.5 ? -1 : 1;
    waveK = ANC(c.decay, [2.4, 1.4, 0.8, 0.45, 0.25]); waveTrem = Math.max(waveTrem, c.dist);
    orb = Math.min(1.6, orb + (0.4 + 0.6 * v) * intensity); orbMode = st5(c.sweep); orbDir = waveDir; orbK = ANC(c.contour, [7, 5, 3.5, 2.4, 1.6]); btrem = Math.max(btrem, c.dist);
  }
  function chord(v, c) {
    const t = now(); counts.chords++; last.chord = t; lastChordT = t; chordLive = true;
    if (mode === 'auto' && word !== 1) setWord(1);
    const n = 3 + Math.round(c.shape * 3), col = st5(c.color);
    keyFrom = st5(c.sweep); keySoft = c.contour; pressLife = ANC(c.decay, [0.25, 0.45, 0.7, 1.2, 2]);
    for (let i = 0; i < n; i++) { const k = KE.n; if (add(KE, t + i * 0.12)) { keyCol[k] = col; keyTiltA[k] = (R() - 0.5) * c.dist * 0.4; } }
    kbTurnT = (counts.chords % 2 ? 1 : -1) * (0.25 + 0.25 * v) * persp;   // o teclado gira um pouco em 3D a cada acorde
    const top = Math.max(1, KE.n), root = (R() * Math.max(1, top - 4)) | 0; for (const k of [0, 2, 4]) if (root + k < KE.n) press[root + k] = t; counts.notes += 3;
    if (TT.n) { ghostLay = col; ghostN = Math.min(2, 1 + Math.round(c.shape)); ghostT = t; ghostLife = ANC(c.decay, [0.8, 1.4, 2.4, 4, 7]); ghostSw = c.sweep; ghostSk = c.dist; }
  }
  function snare(v, c) {
    const t = now(); counts.snares++; last.snare = t;
    if (FR.n < 5) {   // a moldura: um lado por batida, depois o papel
      frameCol = st5(c.color); frameW = 1 + c.shape * 3; frameStart = st5(c.sweep); frameWave = c.contour; frameJit = c.dist; frameDur = ANC(c.decay, [0.35, 0.6, 0.9, 1.4, 2.2]);
      if (frameStart === 4 && FR.n < 4) { while (FR.n < 4) { sideOf[FR.n] = FR.n; add(FR, t); } }   // SWEEP no fim: os quatro lados juntos
      else { if (FR.n < 4) sideOf[FR.n] = (FR.n + frameStart) % 4; add(FR, t); }
      return;
    }
    // quadro pronto: a cada 2 compassos (4 caixas) uma tinta se dissolve na outra e o quadro se abre em
    // pedaços que voltam; nas outras caixas, só as placas de tinta escorregam um pouco
    snPost++;
    if (snPost % 4 !== 1) { misreg = Math.max(misreg, (1.5 + c.dist * 8) * persp * (0.6 + 0.4 * v)); misregT = R() * TAU; return; }
    const org = st5(c.color);
    if (org === 0) pal = (pal + 1) % PALS.length; else if (org === 1) pal = LIGHTP.filter((i) => i !== pal)[(R() * 3) | 0]; else if (org === 2) pal = DARKP.find((i) => i !== pal) ?? 1; else if (org === 3) pal = pal === 5 ? 0 : 5; else pal = (pal + 1 + ((R() * (PALS.length - 1)) | 0)) % PALS.length;
    palT = t; palLife = ANC(c.decay, [0.6, 1.4, 1e9, 1e9, 1e9]); counts.colors++;
    fragN = 2 + Math.round(c.shape * 4); fragDir = st5(c.sweep); fragForce = (0.3 + c.contour * 1.2) * (0.6 + 0.4 * v) * intensity; fragT = t; fragLife = ANC(c.decay, [0.8, 1.3, 2, 3.2, 5]);
    frags = []; for (let i = 0; i < fragN * fragN; i++) frags.push({ a: R() * TAU, r: R(), rot: (R() - 0.5) * 0.3, rx: (R() - 0.5) * 2, ry: (R() - 0.5) * 2 });
    misreg = Math.max(misreg, (2 + c.dist * 12) * persp); misregT = R() * TAU;
  }
  function hat(v, c) {
    const t = now(); counts.hats++; last.hat = t;
    grainL = Math.min(1, grainL + 0.06);
    const tot = textAll().length, k = 1 + (v > 0.6 ? 1 : 0);
    for (let i = 0; i < k && TX.n < tot; i++) { TX.at[TX.n] = t + i * 0.07; TX.n++; }   // letra a letra, como tinta
    dust(v, c, t);
  }
  // poeira leve (das letras do título, ou do texto)
  function dust(v, c, t) {
    const n = Math.round((1 + 5 * v) * (0.5 + 0.5 * intensity)), kind = st5(c.color), mode5 = st5(c.sweep), life = ANC(c.decay, [0.6, 1, 1.6, 2.6, 4]);
    for (let i = 0; i < n; i++) {
      const p = PT.find((q) => !q.on); if (!p) break;
      const src = letters.length && TT.n ? letters[(R() * Math.min(TT.n, letters.length)) | 0] : { x: cursor[0], y: cursor[1], h: 24 };
      p.on = true; p.born = t; p.life = life * (0.7 + R() * 0.6); p.kind = kind; p.mode = mode5; p.x = src.x + (R() - 0.5) * src.h * 0.6; p.y = src.y - src.h * (0.2 + R() * 0.6);
      const a = R() * TAU, sp = (14 + R() * 40) * (1 + c.dist * 1.5);
      p.vx = Math.cos(a) * sp; p.vy = Math.sin(a) * sp; if (mode5 === 1) { p.vx *= 0.3; p.vy = -Math.abs(p.vy) - 18; } else if (mode5 === 2) { p.vx = (R() < 0.5 ? -1 : 1) * (30 + R() * 50); p.vy *= 0.2; } else if (mode5 === 3) { p.ox = p.x; p.oy = p.y; p.ang = a; p.rad = 3; }
      p.s = (1.8 + R() * 2.8) * (1 + c.shape * 1.4); p.vib = c.contour; p.c = (kind + ((R() * 2) | 0)) % 4; p.rot = R() * TAU; p.ph = R() * TAU;
    }
  }
  function perc(v, c) {
    const t = now(); counts.percs++; last.perc = t;
    if (BA.n < BA.max) { add(BA, t); return; }                                   // o "05 anos", letra por letra
    // depois: uma mancha de tinta que floresce e some
    const b = BL.find((q) => !q.on) || BL.reduce((a, q) => (a.born < q.born ? a : q));
    const side = R() < 0.5;
    b.on = true; b.born = t; b.life = ANC(c.decay, [1.2, 2, 3.2, 5, 8]); b.kind = st5(c.color); b.r = (0.03 + 0.04 * c.shape + 0.01 * v) * Math.min(L0.W, L0.H);
    b.x = side ? L0.px + L0.pw * (0.06 + R() * 0.22) : L0.px + L0.pw * (0.72 + R() * 0.22); b.y = L0.py + L0.ph * (0.15 + R() * 0.7);
    b.vx = [0, 0, 1, -1, 0][st5(c.sweep)] * 10; b.vy = [-8, 10, 0, 0, -16][st5(c.sweep)]; b.wob = c.contour; b.sk = c.dist; b.c = (R() * 4) | 0; b.rot = R() * TAU;
  }
  function echo(type, v, c) {   // réplicas de delay/reverb: mexem, não montam
    counts.echoes++;
    if (type === 'kick') { if (TT.n) { shocks.push({ t0: now(), v: v * 0.35 * intensity, dir: st5(c.sweep), el: c.contour, life: 0.4, frag: 0 }); if (shocks.length > 6) shocks.shift(); } }
    else if (type === 'bass') { waveAT = Math.min(2.6, waveAT + 0.15 * v); orb = Math.min(1.6, orb + 0.12 * v); }
    else if (type === 'snare') { if (FR.n >= 5) misreg = Math.max(misreg, 3 * persp); }
    else if (type === 'chord') { if (KE.n) press[(R() * KE.n) | 0] = now(); }
    else if (type === 'hat') { grainL = Math.min(1, grainL + 0.02); }
  }
  function hit(type, amount = 1, ctx) {
    const v = clamp(Number.isFinite(+amount) ? +amount : 1, 0, 1), c = ctx || { ...PR(type), v };
    if (c.replica) return echo(type, v, c);
    if (type === 'kick') kick(v, c); else if (type === 'bass') bass(v, c); else if (type === 'hat') hat(v, c);
    else if (type === 'snare') snare(v, c); else if (type === 'perc') perc(v, c); else if (type === 'chord') chord(v, c);
  }
  // som calado uns 4 compassos: a parte dele vai embora, de trás pra frente
  function leaving(t) {
    const idle = clamp(16 * beatLen(), 6, 12), step = 0.35 * beatLen();
    const go = (role, fn) => { if (t - last[role] > idle && t - leaveT[role] > step) { leaveT[role] = t; fn(); } };
    go('kick', () => remove(TT, t));
    go('bass', () => { if (!remove(FO, t)) remove(LI, t); });
    go('chord', () => { remove(KE, t); remove(KE, t); });
    go('snare', () => { if (remove(FR, t) && FR.n < 5) { pal = 0; frags = []; snPost = 0; } });
    go('hat', () => { for (let i = 0; i < 2 && TX.n > 0; i++) { TX.n--; TX.out[TX.n] = t; } grainL = Math.max(0, grainL - 0.04); });
    go('perc', () => remove(BA, t));
  }

  // ---------- desenho ----------
  const L0 = { W: 1, H: 1, tx: 0, ty: 0, tw: 1, th: 1, px: 0, py: 0, pw: 1, ph: 1, bx: 0, by: 0, bw: 1, bh: 1, port: false };
  let letters = [];
  const cursor = [0, 0];
  const metrics = new Map();
  function letterW(ctx, ch, size, font = TITLE) { const k = ch + '|' + size + '|' + (font === TITLE ? 0 : 1); let w = metrics.get(k); if (w == null) { ctx.font = `${size}px ${font}`; w = ctx.measureText(ch).width; metrics.set(k, w); } return w; }
  function layout(W, H) {
    const port = H > W * 1.05, m = Math.min(W, H) * 0.04;
    L0.W = W; L0.H = H; L0.port = port;
    L0.tx = m; L0.ty = m; L0.tw = W - 2 * m; L0.th = H * (port ? 0.19 : 0.18);
    L0.px = m; L0.py = L0.ty + L0.th + H * 0.04; L0.pw = W - 2 * m; L0.ph = H * (port ? 0.5 : 0.53);
    L0.bx = m; L0.by = L0.py + L0.ph + H * 0.03; L0.bw = W - 2 * m; L0.bh = H - m - L0.by;
    cursor[0] = L0.bx + L0.bw * 0.1; cursor[1] = L0.by + L0.bh * 0.6;
  }
  function wordLetters(ctx, wi, out) {
    out.length = 0;
    const text = WORDS[wi], lines = wi === 1 && L0.port ? ['FESTA LÁ', 'EM CIMA'] : [text], lh = L0.th / lines.length;
    let size = lh / 0.88;
    for (const ln of lines) { let w = 0; for (const ch of ln) w += letterW(ctx, ch, 100); size = Math.min(size, L0.tw / (w / 100) * (wi === 0 ? 0.62 : 1)); }
    size = Math.floor(size);
    lines.forEach((ln, li) => {
      let w = 0; for (const ch of ln) w += letterW(ctx, ch, size);
      const extra = wi === 0 ? Math.min(size * 0.5, (L0.tw - w) / Math.max(1, ln.length - 1)) : 0, tot = w + extra * (ln.length - 1);
      let x = L0.tx + (L0.tw - tot) / 2;
      const base = L0.ty + lh * (li + 1) - lh * 0.02;
      for (const ch of ln) { const cw = letterW(ctx, ch, size); if (ch !== ' ') out.push({ ch, x: x + cw / 2, y: base, w: cw, h: size * 0.74, size }); x += cw + extra; }
    });
    return out;
  }
  const OLD = [];
  // a onda do kick passando pelas letras: sobe e desce macio (sem salto)
  function shockAt(i, n, t, s) {
    const u = n > 1 ? i / (n - 1) : 0.5, d = s.dir === 0 ? Math.abs(u - 0.5) * 2 : s.dir === 1 ? u : s.dir === 2 ? 1 - u : s.dir === 3 ? (i % 2) * 0.5 : Math.sin(u * Math.PI);
    const k = (t - s.t0 - d * 0.22) / s.life; if (k < 0 || k > 1) return 0;
    const env = Math.sin(Math.PI * Math.pow(k, 0.6));                            // sobe rápido, desce devagar
    return s.v * env * (s.el > 0.05 ? 0.6 + 0.4 * Math.cos(k * Math.PI * (2 + s.el * 4)) : 1);
  }
  // R3 (opcional): { yaw: giro em torno do eixo de pé, pitch: aceno pra frente, dep: volume em px, col: cor do volume }
  function drawGlyph(ctx, P, L, a, style, fragAmt, R3) {
    ctx.save();
    ctx.translate(L.x, L.y);
    let sx = 1, sy = 1, sk = 0, dy = 0;
    if (dType === 0) { sx = sy = 1 + a * 0.16; }
    else if (dType === 1) { sy = 1 + a * 0.3; sx = 1 - a * 0.08; }
    else if (dType === 2) { sk = a * 0.25; }
    else if (dType === 3) { dy = -a * L.h * 0.14; }
    else { sy = 1 + a * 0.28; }
    if (dType === 4) { ctx.translate(0, -L.h); ctx.scale(1, sy); ctx.translate(0, L.h); } else ctx.translate(0, dy);
    ctx.transform(sx, 0, -sk - (L.skew || 0), dType === 4 ? 1 : sy, 0, 0);
    if (L.rot) ctx.rotate(L.rot);
    let ox = 0, oy = 0, nL = 0;
    if (R3) {   // 3D: o lado que se afasta encolhe e o volume aparece do lado que virou
      const cy = Math.cos(R3.yaw), cp = Math.cos(R3.pitch);
      ctx.translate(0, -L.h * 0.5); ctx.scale(Math.max(0.06, cy), Math.max(0.06, cp)); ctx.translate(0, L.h * 0.5);
      if (R3.dep > 0.6) { ox = (E3.x + Math.sin(R3.yaw) * 1.1) * R3.dep / Math.max(0.25, cy); oy = (E3.y + Math.sin(R3.pitch) * 1.1) * R3.dep / Math.max(0.25, cp); nL = clamp(Math.round(Math.hypot(ox, oy) / 1.6), 2, 10); }
    }
    ctx.font = `${L.size}px ${TITLE}`; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    if (nL) {   // o volume: a letra empilhada pra dentro do papel, na segunda tinta
      const ec = R3.col || P.p2;
      if (style === 1) { ctx.lineWidth = Math.max(1.5, L.size * 0.02); ctx.strokeStyle = ec; for (let k = nL; k >= 1; k -= 2) ctx.strokeText(L.ch, ox * k / nL, oy * k / nL); }
      else { ctx.fillStyle = ec; for (let k = nL; k >= 1; k--) ctx.fillText(L.ch, ox * k / nL, oy * k / nL); }
    }
    const paint = (dx, dy2) => {
      if (style === 1) { ctx.lineWidth = Math.max(2, L.size * 0.035); ctx.strokeStyle = P.ink; ctx.strokeText(L.ch, dx, dy2); return; }
      ctx.fillStyle = style === 3 ? fillPat('stripe', P.ink, ctx) : style === 4 ? fillPat('dot', P.ink, ctx) : P.ink;
      ctx.fillText(L.ch, dx, dy2);
    };
    if (style === 2) { ctx.fillStyle = P.p2; ctx.fillText(L.ch, L.size * 0.035 * persp, L.size * 0.03 * persp); }
    if (fragAmt > 0.02) {
      for (let s = 0; s < 3; s++) { ctx.save(); ctx.beginPath(); ctx.rect(-L.w, -L.h * (1 - s / 3) - 2, L.w * 2, L.h / 3 + 2); ctx.clip(); paint((s - 1) * fragAmt * L.w * 0.25, 0); ctx.restore(); }
    } else paint(0, 0);
    ctx.restore();
  }
  // a entrada de uma letra: vira de lado pra frente (3D), aparecendo como tinta; a saída vira de volta e some
  function withEntry(ctx, L, k, out, fn) {
    if (k >= 0.999) return fn();
    if (k <= 0.001) return;
    ctx.save(); ctx.globalAlpha *= k; ctx.translate(0, (1 - k) * L.h * (out ? 0.25 : 0.12));
    fn(); ctx.restore();
  }
  const yawOf = (i, t) => Math.sin(t * 0.45 - i * 0.55) * 0.3;
  function drawTitle(ctx, P, t, vis) {
    const sp = 1 + (vis.artic || 0) * 0.15;
    wordLetters(ctx, word, letters);
    // as letras respiram: cada uma boia devagar, no seu tempo
    letters.forEach((L, i) => { L.x = L0.tx + L0.tw / 2 + (L.x - L0.tx - L0.tw / 2) * sp; L.y += Math.sin(t * 0.9 + i * 0.8) * L.h * 0.018; L.rot = Math.sin(t * 0.6 + i * 1.3) * 0.012; L.skew = (vis.geom || 0) * 0.3; });
    const n = letters.length, fl = t - flipT, flipping = fl < 1.4, dep3 = L0.th * 0.07 * persp;
    // o giro 3D passa pela palavra como uma onda lenta
    // as cópias do acorde: se afastam do título e somem (no máximo duas)
    const ga = t - ghostT;
    if (ghostN && ga < ghostLife) {
      const k = ga / ghostLife, a = 0.55 * (1 - smooth(k)) * smooth(ga / 0.3), drift = soft(Math.min(1, ga / (ghostLife * 0.7)));
      for (let g = ghostN; g >= 1; g--) {
        ctx.save(); ctx.globalAlpha = a / g;
        const off = g * L0.th * 0.3 * persp * drift, wv = ghostSw > 0.05 ? Math.sin(t * 1.6 + g) * ghostSw * L0.th * 0.08 : 0;
        if (ghostLay === 0) ctx.translate(0, off + wv);
        else if (ghostLay === 1) ctx.translate((g % 2 ? -1 : 1) * L0.tw * 0.025 * drift, off * 0.8 + wv);
        else if (ghostLay === 2) { ctx.translate(L0.W / 2, L0.ty + L0.th); ctx.rotate((g % 2 ? 1 : -1) * 0.06 * g * drift); ctx.translate(-L0.W / 2, -L0.ty - L0.th); }
        else if (ghostLay === 3) ctx.translate(g * L0.tw * 0.03 * drift, off * 0.7 + wv);
        else { const s = 1 + g * 0.08 * drift; ctx.translate(L0.W / 2, L0.ty + L0.th / 2); ctx.scale(s, s); ctx.translate(-L0.W / 2, -L0.ty - L0.th / 2); }
        if (ghostSk > 0.05) ctx.transform(1, 0, -ghostSk * 0.3 * drift, 1, 0, 0);
        const Pg = { ...P, ink: [P.p2, P.blu][g % 2] };
        for (let i = 0; i < n && i < TT.n; i++) drawGlyph(ctx, Pg, letters[i], 0, 0, 0);
        ctx.restore();
      }
    } else ghostN = 0;
    const mr = misreg;
    for (let pass = mr > 0.5 ? 0 : 1; pass < 2; pass++) {
      const Pp = pass === 0 ? { ...P, ink: P.p2 } : P;
      if (pass === 0) { ctx.save(); ctx.translate(Math.cos(misregT) * mr, Math.sin(misregT) * mr); }
      if (flipping) {   // a troca BENO ↔ FESTA: as letras viram devagar, uma depois da outra
        if (prevWord !== word) wordLetters(ctx, prevWord, OLD);
        for (let i = 0; i < Math.max(n, OLD.length); i++) {
          const p = soft(clamp((fl - i * 0.05) / 0.6, 0, 1)), L = p < 0.5 ? OLD[i] : letters[i];
          if (!L || shown(TT, i, t, 0.9) <= 0) continue;
          ctx.save(); ctx.translate(0, L.y - L.h / 2); ctx.scale(1, Math.max(0.02, Math.abs(Math.cos(p * Math.PI)))); ctx.translate(0, -(L.y - L.h / 2));
          drawGlyph(ctx, Pp, L, 0, pass ? tStyle : 0, 0, { yaw: yawOf(i, t), pitch: 0, dep: pass ? dep3 : 0 }); ctx.restore();
        }
      } else {
        for (let i = 0; i < n; i++) {
          const k = shown(TT, i, t, 0.9); if (k <= 0) continue;
          let a = 0, fr = 0; for (const s of shocks) { const v = shockAt(i, n, t, s); a += v; fr = Math.max(fr, s.frag * Math.abs(v)); }
          const out = isOut(TT, i), turn = (1 - k) * 1.35 * (i % 2 ? 1 : -1) * (out ? -1 : 1);
          withEntry(ctx, letters[i], k, out, () => drawGlyph(ctx, Pp, letters[i], a, pass ? tStyle : 0, pass ? fr : 0, { yaw: yawOf(i, t) + turn, pitch: clamp(a * 0.4, 0, 0.9), dep: pass ? dep3 : 0 }));
        }
      }
      if (pass === 0) ctx.restore();
    }
  }
  // o "05 anos": entra letra por letra (PERC), cada uma subindo de leve; gira e orbita com o baixo
  function drawBadge(ctx, P, t, dt) {
    let any = false; for (let i = 0; i < BA.max; i++) if (shown(BA, i, t, 0.9) > 0) { any = true; break; }
    if (!any) return;
    const ax = L0.px + L0.pw * (L0.port ? 0.66 : 0.74), ay = L0.py + L0.th * 0.08, r = L0.th * 0.3 * orb;
    let tx = 0, ty = 0; const a = orbAng;
    if (orbMode === 0) { tx = Math.cos(a) * r; ty = Math.sin(a) * r * 0.6; } else if (orbMode === 1) { tx = Math.sin(a) * r; ty = Math.sin(a * 2) * r * 0.4; }
    else if (orbMode === 2) { tx = Math.sin(a) * r * 1.4; } else if (orbMode === 3) { ty = -Math.abs(Math.sin(a)) * r; } else { const rr = r * (0.5 + 0.5 * Math.sin(a * 0.5)); tx = Math.cos(a) * rr; ty = Math.sin(a) * rr; }
    bvx += (orbK * orbK * (tx - bx) - 2 * orbK * 0.9 * bvx) * dt; bvy += (orbK * orbK * (ty - by) - 2 * orbK * 0.9 * bvy) * dt; bx += bvx * dt; by += bvy * dt;
    const size = Math.min(L0.th * 0.68, L0.pw * 0.09), dk = dark(P), wob = btrem > 0.02 ? btrem * 4 : 0;
    ctx.save(); ctx.translate(ax + bx + Math.sin(t * 7) * wob, ay + by + Math.cos(t * 6) * wob); ctx.rotate(-0.14 + Math.sin(orbAng * 0.5) * 0.2 * Math.min(1, orb) * orbDir + Math.sin(t * 0.5) * 0.02);
    ctx.scale(Math.max(0.3, Math.cos(Math.sin(orbAng) * 0.55 * Math.min(1, orb) + Math.sin(t * 0.37) * 0.25)), 1);   // o selo vira em 3D com a órbita
    ctx.font = `${size}px ${SCRIPT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    let w = 0; for (const ch of ANOS) w += letterW(ctx, ch, size, SCRIPT) * 0.98;
    const ex = E3.x * size * 0.07 * persp, ey = E3.y * size * 0.07 * persp;
    let x = -w / 2, gi = 0;
    for (const ch of ANOS) {
      const cw = letterW(ctx, ch, size, SCRIPT) * 0.98;
      if (ch !== ' ') {
        const k = shown(BA, gi, t, 0.9); gi++;
        if (k > 0) {
          // a moeda: entra dando um giro e meio em torno do eixo de pé (o verso é escuro) e depois balança
          const spin = (1 - k) * Math.PI * 1.5 * (isOut(BA, gi - 1) ? -1 : 1) + Math.sin(t * 0.8 + gi * 0.9) * 0.22, cs = Math.cos(spin), back = cs < 0;
          ctx.save(); ctx.globalAlpha *= Math.min(1, k * 1.6); ctx.translate(x + cw / 2, (1 - k) * size * (isOut(BA, gi - 1) ? 0.2 : -0.25)); ctx.scale(Math.max(0.05, Math.abs(cs)), 1);
          const sx = Math.sin(spin) * size * 0.06;
          ctx.lineWidth = size * 0.16; ctx.strokeStyle = dk; ctx.fillStyle = dk;
          for (let q = 3; q >= 1; q--) { ctx.strokeText(ch, (ex + sx) * q / 3 / Math.max(0.3, Math.abs(cs)), ey * q / 3); ctx.fillText(ch, (ex + sx) * q / 3 / Math.max(0.3, Math.abs(cs)), ey * q / 3); }
          ctx.lineWidth = size * 0.07; ctx.strokeText(ch, 0, 0); ctx.fillStyle = back ? P.p2 : P.cream; ctx.fillText(ch, 0, 0);
          ctx.restore();
        }
      }
      x += cw;
    }
    ctx.restore();
  }
  const wf = (x) => { const s = waveShape; if (s === 0) return Math.sin(x); if (s === 1) return (2 / Math.PI) * Math.asin(Math.sin(x)); if (s === 2) return Math.tanh(Math.sin(x) * 2.2); if (s === 3) return Math.sin(x) * 0.75 + Math.sin(x * 2) * 0.25; return Math.sin(x) * 0.6 + Math.sin(x * 2.3 + 1) * 0.4; };
  // o quadro (num canvas próprio, transparente, pra poder se abrir em pedaços)
  const PC = mk(2, 2); let pctx = PC.getContext('2d'), grainPat = null;
  const RX = new Float32Array(48), RY = new Float32Array(48);
  // uma pincelada: fita que afina nas pontas, seguindo a curva
  function brush(g, n, w) {
    g.beginPath();
    for (let i = 0; i < n; i++) { const j = Math.max(0, i - 1), k = Math.min(n - 1, i + 1), dx = RX[k] - RX[j], dy = RY[k] - RY[j], l = Math.hypot(dx, dy) || 1, tp = Math.sin(Math.PI * (i / (n - 1))), hw = w * (0.25 + 0.75 * Math.pow(tp, 0.5)); const x = RX[i] - dy / l * hw, y = RY[i] + dx / l * hw; if (i) g.lineTo(x, y); else g.moveTo(x, y); }
    for (let i = n - 1; i >= 0; i--) { const j = Math.max(0, i - 1), k = Math.min(n - 1, i + 1), dx = RX[k] - RX[j], dy = RY[k] - RY[j], l = Math.hypot(dx, dy) || 1, tp = Math.sin(Math.PI * (i / (n - 1))), hw = w * (0.25 + 0.75 * Math.pow(tp, 0.5)); g.lineTo(RX[i] + dy / l * hw, RY[i] - dx / l * hw); }
    g.closePath(); g.fill();
  }
  function panelContent(P, t, W, H, vis) {
    const g = pctx;
    g.clearRect(0, 0, W, H);
    const paper = shown(FR, 4, t, 1.4);
    if (paper > 0) { g.globalAlpha = paper; g.fillStyle = P.cream; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
    const A = waveA * (0.7 + 0.3 * persp) * (1 + (vis.persp || 0) * 0.5), ph = wavePh, persp3 = Math.min(1.6, persp);
    // as linhas onduladas: pinceladas verdes embaixo, azuis em cima; cada uma se desenha ao entrar e segue correndo
    for (let k = 0; k < NL; k++) {
      const green = k % 2 === 0, j = k >> 1;
      if (green && j >= NG) continue; if (!green && j >= NB) continue;
      const e = shown(LI, k, t, 1.6 - lineSoft * 0.8); if (e <= 0) continue;
      const prog = isOut(LI, k) ? 1 : e;
      g.fillStyle = green ? P.grn : P.blu; g.globalAlpha = isOut(LI, k) ? e : Math.min(1, 0.4 + e);
      const x0 = green ? 0 : 0.5, x1 = green ? 0.62 : 1, y0 = green ? 0.56 + j * 0.034 : 0.04 + j * 0.03;
      let u0 = 0, u1 = 1;
      if (lineFrom === 0) u1 = prog; else if (lineFrom === 1) u0 = 1 - prog; else if (lineFrom === 2) { u0 = 0.5 - prog / 2; u1 = 0.5 + prog / 2; } else if (lineFrom === 3) { u0 = (1 - prog) * 0.5; u1 = 1 - (1 - prog) * 0.5; } else { u0 = 0; u1 = prog; }
      if (u1 - u0 < 0.01) continue;
      const N = 40, tr = waveTrem > 0.02 ? waveTrem : 0;
      // 3D: verdes = chão (a de baixo na frente), azuis = teto (a de cima na frente)
      const far = green ? 1 - j / (NG - 1) : j / (NB - 1), sc = 1 / (1 + far * 0.9 * persp3), hx = W * ((green ? 0.31 : 0.75) + Math.sin(camYaw) * 0.12), hy = H * ((green ? 0.47 : 0.5) + Math.sin(camPitch) * 0.08);
      for (let i = 0; i < N; i++) {
        const u = u0 + (u1 - u0) * i / (N - 1);
        const X = (x0 + u * (x1 - x0)) * W, Y = (y0 + (green ? 0.045 : 0.032) * wf(u * (green ? 7 : 9) + (green ? -1 : 1) * ph * waveDir + j * 0.22) * A * (green ? 1 : 0.4 + u)) * H + (tr ? Math.sin(t * 9 + i * 0.9 + j) * tr * 2.5 : 0);
        RX[i] = hx + (X - hx) * sc; RY[i] = hy + (Y - hy) * sc;
      }
      brush(g, N, Math.max(0.8, H * (green ? 0.0045 : 0.0035)) * (lineFrom === 4 ? 0.6 + 0.4 * Math.sin(j) : 1) * (0.35 + 0.65 * sc));
    }
    g.globalAlpha = 1;
    keyboard(g, W, H, P, [-0.05, 0.1], [1.05, 0.66], 0.3, 0, NY, P.yel, t, vis);
    keyboard(g, W, H, P, [0.3, 1.12], [1.08, 0.5], 0.27, NY, NC, P.cream, t, vis);
  }
  // um teclado em 3D: uma tábua em faixa diagonal que gira devagar (perspectiva), teclas com altura. As teclas
  // deslizam (ou descem) pro lugar; uma onda lenta sobe e desce por elas; a tecla tocada afunda e volta.
  const sideCache = new Map();
  const sideOfCol = (c, P) => { const k = c + P.ink; let v = sideCache.get(k); if (!v) { if (sideCache.size > 64) sideCache.clear(); v = mixHex(c, lum(c) > 0.35 ? '#1c1a15' : P.ink, 0.45); sideCache.set(k, v); } return v; };
  const QX = new Float32Array(8), QY = new Float32Array(8);
  function block(g, n) {   // QX/QY[0..n-1] = base, [n..2n-1] = topo: laterais (escuras) e topo
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; g.beginPath(); g.moveTo(QX[i], QY[i]); g.lineTo(QX[j], QY[j]); g.lineTo(QX[n + j], QY[n + j]); g.lineTo(QX[n + i], QY[n + i]); g.closePath(); g.fill(); g.stroke(); }
  }
  function keyboard(g, W, H, P, a, b, wid, off, N, col, t, vis) {
    const ax = a[0] * W, ay = a[1] * H, bx2 = b[0] * W, by2 = b[1] * H, L = Math.hypot(bx2 - ax, by2 - ay), ux = (bx2 - ax) / L, uy = (by2 - ay) / L, vx = -uy, vy = ux, hw = wid * H / 2;
    const kw = L / N, mag = vis.magnet || 0, cols = [col, P.blu, P.grn, P.p2, P.cream];
    const cxk = (ax + bx2) / 2, cyk = (ay + by2) / 2, f = Math.max(W, H) * 1.7;
    const yawK = Math.sin(t * 0.13 + off * 0.1) * 0.3 * Math.min(1.6, persp) + kbTurn * (off ? -1 : 1), pitK = Math.sin(t * 0.17 + off) * 0.25 * Math.min(1.6, persp);
    const syw = Math.sin(yawK), cyw = Math.cos(yawK), spt = Math.sin(pitK), cpt = Math.cos(pitK), th = hw * 0.26 * persp;
    // ponto da tábua: s ao longo, v de lado, h pra cima (na direção contrária à profundidade da tela)
    const P3 = (s, v, h, o) => { const sl = s - L / 2, z = sl * syw + v * spt, sc = f / (f + z), X = (ux * sl * cyw + vx * v * cpt) * sc, Y = (uy * sl * cyw + vy * v * cpt) * sc; QX[o] = cxk + X - E3.x * h * sc; QY[o] = cyk + Y - E3.y * h * sc; };
    const dk = dark(P);   // pretas e contorno sempre escuros (mesmo com a tinta clara)
    g.lineWidth = Math.max(1, H * 0.003); g.strokeStyle = dk;
    const vis2 = new Float32Array(N), hgt = new Float32Array(N), asc = ux * E3.x + uy * E3.y > 0;   // ordem de desenho: de trás pra frente
    for (let q = 0; q < N; q++) {
      const i = asc ? q : N - 1 - q, id = off + i, e = shown(KE, id, t, 1.1 - keySoft * 0.5); vis2[i] = e; if (e <= 0) continue;
      const out = isOut(KE, id);
      const p = t - press[id], down = (p >= 0 && p < pressLife ? Math.sin(Math.PI * Math.pow(p / pressLife, 0.5)) : 0) + (mag > 0.2 ? Math.max(0, Math.sin(t * 2 - i * 0.6)) * mag * 0.4 : 0);
      const wave = Math.sin(t * 1.1 - i * 0.45) * 0.22;      // a onda lenta que passa pelo teclado
      let ds = 0, dv = 0, up = 0, u = out ? 0 : 1 - e;
      if (keyFrom === 0) dv = -hw * 1.2 * u; else if (keyFrom === 1) dv = hw * 1.2 * u; else if (keyFrom === 2) ds = -kw * 3 * u; else if (keyFrom === 3) ds = kw * 3 * u; else up = hw * 2.5 * u;   // SWEEP no fim: desce do alto
      const h = th * clamp(1 - 0.8 * down + wave, 0.08, 1.5) + up, tl = keyTiltA[id] * kw * 2.5;
      hgt[i] = h;
      const s0 = i * kw + kw * 0.04 + ds, s1 = (i + 1) * kw - kw * 0.04 + ds;
      g.globalAlpha = e;
      const kc = down > 0.3 ? P.p2 : cols[keyCol[id] || 0];
      P3(s0 - tl, -hw + dv, up, 0); P3(s1 - tl, -hw + dv, up, 1); P3(s1 + tl, hw + dv, up, 2); P3(s0 + tl, hw + dv, up, 3);
      P3(s0 - tl, -hw + dv, h, 4); P3(s1 - tl, -hw + dv, h, 5); P3(s1 + tl, hw + dv, h, 6); P3(s0 + tl, hw + dv, h, 7);
      g.fillStyle = sideOfCol(kc, P); block(g, 4);
      g.fillStyle = kc; g.beginPath(); g.moveTo(QX[4], QY[4]); g.lineTo(QX[5], QY[5]); g.lineTo(QX[6], QY[6]); g.lineTo(QX[7], QY[7]); g.closePath(); g.fill(); g.stroke();
    }
    // as pretas: mais altas, por cima das brancas (só entram com as duas vizinhas)
    for (let q = 1; q < N; q++) {
      const i = asc ? q : N - q, m = i % 7; if (m === 3 || m === 0) continue;
      const e = Math.min(vis2[i - 1], vis2[i]); if (e <= 0.05) continue;
      const s = i * kw, bwid = kw * 0.32, h0 = (hgt[i - 1] + hgt[i]) / 2, h1 = h0 + th * 0.55;
      g.globalAlpha = e;
      P3(s - bwid, -hw, h0, 0); P3(s + bwid, -hw, h0, 1); P3(s + bwid, hw * 0.15, h0, 2); P3(s - bwid, hw * 0.15, h0, 3);
      P3(s - bwid, -hw, h1, 4); P3(s + bwid, -hw, h1, 5); P3(s + bwid, hw * 0.15, h1, 6); P3(s - bwid, hw * 0.15, h1, 7);
      g.fillStyle = sideOfCol(dk, { ink: P.cream }); block(g, 4);
      g.fillStyle = dk; g.beginPath(); g.moveTo(QX[4], QY[4]); g.lineTo(QX[5], QY[5]); g.lineTo(QX[6], QY[6]); g.lineTo(QX[7], QY[7]); g.closePath(); g.fill(); g.stroke();
    }
    g.globalAlpha = 1;
  }
  function drawPanel(ctx, P, t, S, vis) {
    const pw = L0.pw, ph = L0.ph, D = S.DPR, cw = Math.max(2, Math.round(pw * D)), chh = Math.max(2, Math.round(ph * D));
    if (PC.width !== cw || PC.height !== chh) { PC.width = cw; PC.height = chh; pctx = PC.getContext('2d'); }
    pctx.setTransform(D, 0, 0, D, 0, 0);
    panelContent(P, t, pw, ph, vis);
    // o quadro se abre em pedaços e volta devagar (a caixa, com o quadro pronto)
    const fa = (t - fragT) / fragLife, fr = FR.n >= 5 && fa >= 0 && fa < 1 ? Math.sin(Math.PI * Math.pow(fa, 0.45)) * fragForce : 0;
    if (fr > 0.01 && fragN > 1) {
      const n = fragN, tw = pw / n, th = ph / n;
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        const f = frags[j * n + i] || { a: 0, r: 0, rot: 0 }, cx = (i + 0.5) / n - 0.5, cy = (j + 0.5) / n - 0.5;
        let dx = 0, dy = 0;
        if (fragDir === 0) { dx = cx; dy = cy; } else if (fragDir === 1) dx = (j % 2 ? 1 : -1) * 0.5; else if (fragDir === 2) dy = (i % 2 ? 1 : -1) * 0.5; else if (fragDir === 3) { dx = cx + cy; dy = cy - cx; } else { dx = Math.cos(f.a) * 0.5; dy = Math.sin(f.a) * 0.5; }
        const ox = dx * pw * 0.08 * fr * (0.6 + f.r), oy = dy * ph * 0.08 * fr * (0.6 + f.r);
        ctx.save(); ctx.translate(L0.px + (i + 0.5) * tw + ox, L0.py + (j + 0.5) * th + oy); ctx.rotate(f.rot * fr * (fragDir === 4 ? 1.5 : 0.4)); ctx.scale(Math.cos(clamp((f.ry || 0) * fr, -1.2, 1.2)), Math.cos(clamp((f.rx || 0) * fr, -1.2, 1.2)));   // cada pedaço vira em 3D
        ctx.drawImage(PC, i * tw * D, j * th * D, tw * D, th * D, -tw / 2, -th / 2, tw, th); ctx.restore();
      }
    } else ctx.drawImage(PC, 0, 0, cw, chh, L0.px, L0.py, pw, ph);
    // a moldura: um traço à mão, cada lado se desenhando do seu canto (CONTOUR: ondulado; DISTORTION: a mão treme, macio)
    const fc = [P.ink, P.p2, P.blu, P.grn, P.ink][frameCol], lw = Math.max(1.5, Math.min(L0.W, L0.H) * 0.0035 * frameW), x0 = L0.px, y0 = L0.py, x1 = x0 + pw, y1 = y0 + ph;
    const SIDES = [[x0, y0, x1, y0], [x1, y0, x1, y1], [x1, y1, x0, y1], [x0, y1, x0, y0]];
    ctx.strokeStyle = fc; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (let s = 0; s < 4; s++) {
      const e = shown(FR, s, t, frameDur); if (e <= 0) continue;
      const sd = SIDES[sideOf[s]], out = isOut(FR, s), k = out ? 1 : e, len = Math.hypot(sd[2] - sd[0], sd[3] - sd[1]), nx = -(sd[3] - sd[1]) / len, ny = (sd[2] - sd[0]) / len;
      ctx.globalAlpha = out ? e : 1;
      ctx.beginPath();
      const M = 24;
      for (let i = 0; i <= M; i++) {
        const u = (i / M) * k, wv = Math.sin(u * Math.PI * 3 + t * 0.8 + s) * frameWave * lw * 2.2 + Math.sin(u * 23 + t * 3 + s * 2) * frameJit * lw * 1.2;
        const x = sd[0] + (sd[2] - sd[0]) * u + nx * wv, y = sd[1] + (sd[3] - sd[1]) * u + ny * wv;
        if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
      }
      ctx.stroke();
      if (frameW > 2.5) { ctx.save(); ctx.lineWidth = lw * 0.35; const o = lw * 1.8; ctx.beginPath(); ctx.moveTo(sd[0] - nx * o, sd[1] - ny * o); ctx.lineTo(sd[0] + (sd[2] - sd[0]) * k - nx * o, sd[1] + (sd[3] - sd[1]) * k - ny * o); ctx.stroke(); ctx.restore(); }   // fio duplo
    }
    ctx.globalAlpha = 1;
    const sp = shown(FR, 4, t, 1.4);
    if (sp > 0) {   // os recortes de ruído, com o papel
      const sw = Math.max(18, pw * 0.07), sh = Math.max(5, ph * 0.018);
      ctx.globalAlpha = sp * 0.9;
      for (let k = 0; k < 5; k++) { const x = L0.px + pw * (0.06 + k * 0.2); ctx.drawImage(speck, x, L0.py - sh / 2, sw, sh); ctx.drawImage(speck, x + pw * 0.07, L0.py + ph - sh / 2, sw, sh); }
      ctx.globalAlpha = 1;
    }
  }
  // FORTALEZA boiando na onda: entra letra a letra (baixo), sobe de leve com o kick
  function drawFortaleza(ctx, P, t) {
    let w100 = 0; for (const ch of FORT) w100 += letterW(ctx, ch, 100);
    const target = L0.pw * (L0.port ? 0.86 : 0.56), size = Math.floor(Math.min(L0.ph * 0.3, target / (w100 / 100 * 1.1)));
    const x0 = L0.px + L0.pw * 0.05, yb = L0.py + L0.ph * 0.88, A = L0.ph * 0.05 * waveA, kk = 1.6, dk = dark(P);
    ctx.font = `${size}px ${TITLE}`; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.lineJoin = 'round';
    let x = x0;
    for (let i = 0; i < 9; i++) {
      const cw = letterW(ctx, FORT[i], size) * 1.1, cx = x + cw / 2; x += cw;
      const e = shown(FO, i, t, 1.1); if (e <= 0) continue;
      const u = (cx - x0) / target, ph2 = u * kk * TAU * 0.5 - wavePh * waveDir, y = yb + wf(ph2) * A, dydx = (wf(ph2 + 0.05) - wf(ph2 - 0.05)) / 0.1 * A * (kk * Math.PI) / target;
      const j = (t - fortJ[i]) / 0.9, lift = j >= 0 && j < 1 ? Math.sin(Math.PI * Math.pow(j, 0.6)) * size * 0.16 * intensity : 0;
      // 3D: a letra vira acompanhando a inclinação da onda (e entra virando de lado); o volume é a tinta escura
      const yaw = clamp(Math.atan(dydx) * 1.3 + Math.sin(t * 0.6 + i * 0.7) * 0.25 + (1 - e) * 1.3 * (isOut(FO, i) ? -1 : 1), -1.4, 1.4), cyw = Math.max(0.08, Math.cos(yaw));
      const dep = size * 0.085 * persp, ox = (E3.x + Math.sin(yaw) * 1.1) * dep / Math.max(0.25, cyw), oy = E3.y * dep, nL = clamp(Math.round(Math.hypot(ox * cyw, oy) / 1.6), 2, 9);
      ctx.save(); ctx.globalAlpha = e; ctx.translate(cx, y - lift + (1 - e) * size * (isOut(FO, i) ? 0.3 : 0.4)); ctx.rotate(Math.atan(dydx) * 0.8); ctx.scale(cyw, 1);
      ctx.fillStyle = dk; for (let k = nL; k >= 1; k--) ctx.fillText(FORT[i], ox * k / nL, oy * k / nL);
      ctx.lineWidth = size * 0.06; ctx.strokeStyle = dk; ctx.strokeText(FORT[i], 0, 0); ctx.fillStyle = P.yel; ctx.fillText(FORT[i], 0, 0);
      ctx.restore();
    }
  }
  // 5 DE DEZEMBRO e a mensagem: cada letra aparece como tinta (hi-hat), sem cursor
  function drawBottom(ctx, P, t) {
    const bh = L0.bh, x = L0.bx, y = L0.by;
    if (bh < 10) return;
    const big = Math.min(bh * 0.5, L0.bw * (L0.port ? 0.085 : 0.055)), small = Math.max(10, Math.min(bh * 0.2, big * 0.42));
    const parts = textAll().split('\n'), n = TX.n;
    ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left'; ctx.fillStyle = P.ink;
    const line = (str, offset, size, yy, maxW) => {
      let xx = x, last = [x, yy];
      for (let i = 0; i < str.length; i++) {
        const idx = offset + i, live = idx < n;
        const k = live ? smooth((t - (TX.at[idx] ?? -9)) / 0.7) : 1 - smooth((t - (TX.out[idx] ?? -9)) / 0.6);   // entra e sai como tinta
        if (!live && k <= 0) break;
        const cw = letterW(ctx, str[i], size); if (xx - x + cw > maxW) break;
        if (k > 0) { ctx.globalAlpha = k; ctx.font = `${size}px ${TITLE}`; ctx.fillText(str[i], xx, yy + (1 - k) * size * 0.15); }
        xx += cw; if (live) last = [xx, yy];
      }
      ctx.globalAlpha = 1; return last;
    };
    let c = line(parts[0], 0, big, y + big * 0.9, L0.bw);
    if (n > parts[0].length || (TX.out[parts[0].length + 1] ?? -9) > t - 0.6) c = line(parts[1], parts[0].length + 1, small, y + big * 0.9 + small * 1.25, L0.bw * (L0.port ? 1 : 0.7));
    cursor[0] = c[0]; cursor[1] = c[1];
  }
  // manchas de tinta (perc, depois do "05 anos"): florescem devagar e se desfazem
  function drawBlooms(ctx, P, t, dt) {
    for (const b of BL) {
      if (!b.on) continue;
      const a = (t - b.born) / b.life; if (a > 1) { b.on = false; continue; }
      b.x += b.vx * dt; b.y += b.vy * dt;
      const grow = soft(Math.min(1, a * 2.2)), fade = a < 0.6 ? 1 : 1 - soft((a - 0.6) / 0.4), r = b.r * (0.4 + 0.6 * grow), col = [P.yel, P.blu, P.grn, P.p2][b.c];
      ctx.save(); ctx.globalAlpha = 0.85 * fade; ctx.translate(b.x, b.y); ctx.rotate(b.rot + Math.sin((t - b.born) * 1.3) * b.wob * 0.3); if (b.sk > 0.05) ctx.transform(1, 0, -b.sk * 0.5, 1, 0, 0);
      ctx.fillStyle = col; ctx.strokeStyle = col; ctx.beginPath();
      if (b.kind === 0) { if (b.wob > 0.05) { for (let i = 0; i <= 32; i++) { const aa = i / 32 * TAU, rr = r * (1 + (0.06 + 0.22 * b.wob) * Math.sin(aa * 3 + (t - b.born) * 1.7) * Math.cos(aa * 2 - (t - b.born))); ctx.lineTo(Math.cos(aa) * rr, Math.sin(aa) * rr); } ctx.closePath(); } else ctx.arc(0, 0, r, 0, TAU); ctx.fill(); }   // mancha redonda (CONTOUR: a borda escorre)
      else if (b.kind === 1) { ctx.lineWidth = r * (0.22 + 0.18 * b.wob * (0.5 + 0.5 * Math.sin((t - b.born) * 2.2))); ctx.arc(0, 0, r * 0.85, 0, TAU); ctx.stroke(); }   // anel (CONTOUR: respira)
      else if (b.kind === 2) { ctx.moveTo(0, -r * 1.3); ctx.bezierCurveTo(r * 0.9, -r * 0.2, r * 0.8, r, 0, r); ctx.bezierCurveTo(-r * 0.8, r, -r * 0.9, -r * 0.2, 0, -r * 1.3); ctx.fill(); }   // gota
      else if (b.kind === 3) { ctx.arc(0, 0, r, Math.PI * 0.1, Math.PI * 1.1); ctx.closePath(); ctx.fill(); }                        // meia-lua
      else { for (let i = 0; i <= 24; i++) { const aa = i / 24 * TAU, rr = r * (1 + 0.18 * Math.sin(aa * 5 + (t - b.born) * 2)); ctx.lineTo(Math.cos(aa) * rr, Math.sin(aa) * rr); } ctx.closePath(); ctx.fill(); }   // mancha que respira
      ctx.restore();
    }
  }
  function drawDust(ctx, P, t, dt, vis) {
    const grav = 30 * (1 + (vis.gravity || 0)), cols = [P.ink, P.yel, P.cream, P.blu];
    for (const p of PT) {
      if (!p.on) continue;
      const a = (t - p.born) / p.life; if (a > 1) { p.on = false; continue; }
      if (p.mode === 3) { p.ang += dt * 1.6; p.rad += dt * 22; p.x = p.ox + Math.cos(p.ang) * p.rad; p.y = p.oy + Math.sin(p.ang) * p.rad; }
      else { p.vy += (p.mode === 1 ? -6 : grav * 0.3) * dt; p.x += (p.vx + Math.sin(t * 1.5 + p.ph) * 6) * dt; p.y += p.vy * dt; p.vx *= Math.exp(-dt * 0.8); p.vy *= Math.exp(-dt * 0.6); }
      const s = p.s * (p.mode === 4 ? 1 + a * 2 : 1), jx = p.vib > 0.05 ? Math.sin(t * 12 + p.rot * 9) * p.vib * 1.5 : 0;
      ctx.globalAlpha = Math.sin(Math.PI * a); ctx.fillStyle = cols[p.c]; ctx.strokeStyle = cols[p.c];
      const x = p.x + jx, y = p.y;
      if (p.kind === 0) { ctx.beginPath(); ctx.arc(x, y, s * 0.6, 0, TAU); ctx.fill(); }
      else if (p.kind === 1) ctx.fillRect(x - s / 2, y - s / 2, s, s);
      else if (p.kind === 2) { ctx.beginPath(); ctx.moveTo(x, y - s * 0.7); ctx.lineTo(x + s * 0.6, y + s * 0.5); ctx.lineTo(x - s * 0.6, y + s * 0.5); ctx.closePath(); ctx.fill(); }
      else if (p.kind === 3) { ctx.lineWidth = Math.max(1, s * 0.25); ctx.beginPath(); ctx.moveTo(x - Math.cos(p.rot) * s * 1.5, y - Math.sin(p.rot) * s * 1.5); ctx.lineTo(x + Math.cos(p.rot) * s * 1.5, y + Math.sin(p.rot) * s * 1.5); ctx.stroke(); }
      else { ctx.fillRect(x - s * 0.15, y - s * 0.7, s * 0.3, s * 1.4); ctx.fillRect(x - s * 0.7, y - s * 0.15, s * 1.4, s * 0.3); }
    }
    ctx.globalAlpha = 1;
  }
  // a tinta de agora: uma se dissolve na outra
  function paletteNow(t, pi) {
    if (pi !== palShown) { palFrom = { ...curPal }; palMixT = t; palShown = pi; }
    const k = soft((t - palMixT) / 1.1), T = PALS[pi];
    if (k >= 1) { curPal = T; return T; }
    const o = { name: T.name }; for (const key of PKEYS) o[key] = mixHex(palFrom[key], T[key], k); curPal = o; return o;
  }

  const S = createStage(canvas, (dt, t) => {
    const ctx = S.ctx, vis = VIS();
    if (L0.W !== S.W || L0.H !== S.H) { layout(S.W, S.H); metrics.clear(); }
    chordLive = chordHeld(t);
    if (mode === 'auto' && word === 1 && !chordLive) { if (t - lastClockT < 2) pendingSwitch = true; else setWord(0); }
    if (palLife < 1e8 && t - palT > palLife) { palLife = 1e9; pal = 0; }
    leaving(t);
    waveA += (waveAT - waveA) * ex(2.2, dt); waveAT += (1 - waveAT) * ex(waveK, dt); wavePh += dt * (0.5 + waveA * 0.5) * (0.5 + 0.5 * intensity); waveTrem *= Math.exp(-dt * 0.5);
    orb *= Math.exp(-dt * waveK * 0.6); orbAng += dt * (0.8 + orb * 1.6) * orbDir; btrem *= Math.exp(-dt * 0.6); misreg *= Math.exp(-dt * 1.1);
    for (let i = shocks.length - 1; i >= 0; i--) if (t - shocks[i].t0 > shocks[i].life + 0.5) shocks.splice(i, 1);
    // a câmera balança devagar (LFO de giro e de perspectiva empurram); o volume de tudo acompanha
    camYaw = Math.sin(t * 0.11) * 0.5 + (vis.rot || 0) * 0.4; camPitch = Math.sin(t * 0.083 + 1.3) * 0.4 + (vis.persp || 0) * 0.3;
    E3.x = 0.45 + Math.sin(camYaw) * 0.75; E3.y = 0.55 + Math.sin(camPitch) * 0.5;
    kbTurn += (kbTurnT - kbTurn) * ex(1.4, dt); kbTurnT *= Math.exp(-dt * 0.35);
    if (vis.frag > 0.05 && R() < vis.frag * dt * 6) dust(0.2 * vis.frag, { ...NEU }, t);   // LFO: poeira entre as notas
    const pi = vis.hue > 0.2 ? (pal + 1 + Math.round(vis.hue * 2)) % PALS.length : vis.hue < -0.2 ? (pal + 3) % PALS.length : pal, P = paletteNow(t, pi);
    ctx.fillStyle = P.bg; ctx.fillRect(0, 0, S.W, S.H);
    ctx.save();
    if (vis.pos || vis.rot || vis.scale) { ctx.translate(S.W / 2 + vis.pos * S.W * 0.03, S.H / 2); ctx.rotate(vis.rot * 0.05); ctx.scale(1 + vis.scale * 0.08, 1 + vis.scale * 0.08); ctx.translate(-S.W / 2, -S.H / 2); }
    drawPanel(ctx, P, t, S, vis);
    drawBlooms(ctx, P, t, dt);
    drawFortaleza(ctx, P, t);
    drawTitle(ctx, P, t, vis);
    drawBottom(ctx, P, t);
    drawDust(ctx, P, t, dt, vis);
    drawBadge(ctx, P, t, dt);
    ctx.restore();
    // o granulado da risografia (vem com o hi-hat)
    const ga = grainL * 0.9 + Math.min(0.1, (vis.frag || 0) * 0.3);
    if (ga > 0.01) { ctx.fillStyle = grainPat || (grainPat = ctx.createPattern(grain, 'repeat')); ctx.globalAlpha = Math.min(1, ga); ctx.fillRect(0, 0, S.W, S.H); ctx.globalAlpha = 1; }
  });
  reset();

  const state = () => {
    const parts = PT.reduce((n, p) => n + (p.on ? 1 : 0), 0), bl = BL.reduce((n, b) => n + (b.on ? 1 : 0), 0);
    return { ...counts, word: WORDS[word], mode, chord: chordLive, palette: PALS[pal].name, style: tStyle, deform: dType,
      built: { titulo: TT.n, linhas: LI.n, fortaleza: FO.n, teclas: KE.n, moldura: FR.n, texto: TX.n, granulado: +grainL.toFixed(2), anos: BA.n },
      ghosts: ghostN, wave: +waveA.toFixed(2), orb: +orb.toFixed(2), particles: parts, blooms: bl, fragments: fragN, message: msg, fonts: fontsOK, intensity, persp,
      objects: parts + bl + TT.n + LI.n + FO.n + KE.n + FR.n + BA.n, quality: +S.quality.toFixed(2) };
  };
  return {
    hit, reset, canvas, state, clock,
    destroy: () => { S.destroy(); pats.clear(); metrics.clear(); },
    setText: (m) => { m = String(m).toLowerCase(); if (m === 'beno') { mode = 'beno'; setWord(0); } else if (m === 'festa') { mode = 'festa'; setWord(1); } else mode = 'auto'; },
    getText: () => mode,
    nextText: () => { const m = mode === 'auto' ? 'beno' : mode === 'beno' ? 'festa' : 'auto'; if (m === 'beno') { mode = 'beno'; setWord(0); } else if (m === 'festa') { mode = 'festa'; setWord(1); } else mode = 'auto'; return mode; },
    setHoldBars: (n) => { if (Number.isFinite(+n) && +n >= 0.25) holdBars = +n; },
    setIntensity: (x) => { if (Number.isFinite(+x)) intensity = clamp(+x, 0, 2); },
    setSpeed: (x) => { if (Number.isFinite(+x)) intensity = clamp(+x, 0, 2); },
    setPerspective: (x) => { if (Number.isFinite(+x)) persp = clamp(+x, 0.5, 2.5); },
    setBpm: (b) => { if (b > 30 && b < 300) bpm = b; },
    setMessage: (s) => { msg = String(s == null ? '' : s).slice(0, 80); },
    getMessage: () => msg,
  };
}
