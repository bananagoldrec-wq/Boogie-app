/* SESSÃO 6 — FESTA LÁ EM CIMA · 5 DE DEZEMBRO · FORTALEZA: o cartaz que se monta com a música.

   Referência: o cartaz dos 5 anos da Festa Lá em Cima (fora da estética Bauhaus das outras sessões):
   risografia — fundo laranja, tinta quase preta, creme, amarelo, verde, azul-violeta, granulado.

   COMEÇA SÓ COM O FUNDO. Cada som que entra traz uma parte do cartaz, aos poucos; um som que fica
   calado uns 4 compassos leva a parte dele embora (de trás pra frente), e ela volta a se montar
   quando o som volta. Mínimo: linhas, teclas, letras e pouco mais.
   - KICK   o título, uma letra por batida (BENO; FESTA LÁ EM CIMA enquanto o acorde toca, como antes —
            as letras viram como placas na troca). Montado, o kick faz as letras saltarem e toca o
            teclado amarelo. COLOR o jeito da letra (chapada, contorno, impressão dupla, listrada,
            pontilhada) · SHAPE a deformação (cresce, estica, inclina, onda, derrete) · SWEEP de onde
            vem o choque · CONTOUR mola (também na entrada das letras) · DISTORTION letras fatiadas ·
            DECAY quanto dura · FORTALEZA pula, letra a letra
   - TONE   as linhas onduladas (verdes embaixo, azuis em cima), uma por nota; com as ondas
            formadas, FORTALEZA entra letra por letra, montada nelas; o "05 anos" gira e orbita.
            COLOR sentido · SHAPE forma da onda · SWEEP de onde a linha se desenha (e a órbita) ·
            CONTOUR mola · DISTORTION tremor · DECAY quanto dura
   - CHORD  os teclados de piano, algumas teclas por acorde (o amarelo, depois o creme); toca o
            acorde; troca BENO → FESTA LÁ EM CIMA e multiplica o título (no máximo duas cópias).
            COLOR tinta das teclas e arranjo das cópias · SHAPE quantas teclas e cópias · SWEEP de onde
            a tecla entra · CONTOUR mola · DISTORTION teclas tortas · DECAY quanto a tecla fica afundada
   - SNARE  a moldura, um lado por batida, e depois o papel creme; com o quadro pronto, a caixa TROCA
            AS CORES (outra placa de tinta) e parte o quadro em pedaços que voltam. COLOR cor do fio /
            qual paleta · SHAPE espessura / quantos pedaços · SWEEP por onde começa / pra onde vão ·
            CONTOUR mola / força · DISTORTION tremor / desregistro · DECAY velocidade / quanto dura
   - METAL  o granulado da risografia e o texto, datilografado: 5 DE DEZEMBRO, a mensagem (campo no
            rodapé), 05.12; e micropartículas. COLOR (ponto, quadrado, triângulo, agulha, cruz) ·
            SHAPE porte · SWEEP (explosão, sobe, de lado, espiral, vem pra frente) · CONTOUR vibração ·
            DISTORTION dispersão · DECAY vida
   - PERC   o "05 anos" (no primeiro) e, depois, adesivos recortados (disco, estrela, sol, nota, onda)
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
const easeOut = (k) => 1 - Math.pow(1 - clamp(k, 0, 1), 3);
const spring = (k, el) => { k = clamp(k, 0, 1); if (k >= 1) return 1; return el > 0.05 ? 1 - Math.pow(1 - k, 2) * Math.cos(k * Math.PI * (1 + 3 * el)) : easeOut(k); };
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
const LIGHTP = [0, 2, 3, 4], DARKP = [1, 5];
const WORDS = ['BENO', 'FESTA LÁ EM CIMA'];
// contorno sempre escuro (nas paletas de tinta clara, o fundo escuro faz o papel)
const lum = (h) => { const n = parseInt(h.slice(1), 16); return ((n >> 16) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11) / 255; };
const dark = (P) => (lum(P.ink) > 0.5 ? P.bg : P.ink);
const NG = 11, NB = 14, NL = 2 * Math.max(NG, NB), NY = 20, NC = 15, NK = NY + NC, FORT = 'FORTALEZA';   // linhas: pares verdes, ímpares azuis

// uma parte que se monta: n unidades visíveis, quando cada uma entrou e quando saiu
function units(max) { return { n: 0, max, inT: new Float32Array(max).fill(-9), outT: new Float32Array(max).fill(-9) }; }
const add = (U, t) => { if (U.n >= U.max) return false; U.inT[U.n] = t; U.n++; return true; };
const remove = (U, t) => { if (U.n <= 0) return false; U.n--; U.outT[U.n] = t; return true; };
// quanto da unidade i aparece agora (entrada: 0 → 1 em dur; saída: 1 → 0 em 0,3 s)
const shown = (U, i, t, dur = 0.45) => (i < U.n ? clamp((t - U.inT[i]) / dur, 0, 1) : t - U.outT[i] < 0.3 ? 1 - (t - U.outT[i]) / 0.3 : 0);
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
    const c = mk(8, 8), g = c.getContext('2d'); g.fillStyle = col;
    if (kind === 'stripe') { g.fillRect(0, 0, 8, 4); } else { g.beginPath(); g.arc(4, 4, 2.4, 0, TAU); g.fill(); }
    const p = ctx.createPattern(c, 'repeat'); pats.set(key, p); return p;
  }
  let fontsOK = false;
  if (document.fonts && document.fonts.load) Promise.all([document.fonts.load('80px "Anton"'), document.fonts.load('80px "Shrikhand"')]).then(() => { fontsOK = true; metrics.clear(); }).catch(() => {});

  // ---------- estado ----------
  let pal, palT, palLife, word, prevWord, flipT, mode = opts.start === 'festa' ? 'festa' : 'auto', holdBars = 2, msg = opts.message || '5 anos de festa · vem dançar com a gente';
  let intensity = 1, persp = 1, bpm = null, lastChordT, chordLive, lastClockT, pendingSwitch, counts;
  let tStyle, dType, letEl, shocks, press, curKey, keyCol, keyFrom, keyEl, keyTilt, pressLife, ghostT, ghostLife, ghostLay, ghostN, ghostSw, ghostSk;
  let waveA, waveAT, waveShape, waveDir, wavePh, waveTrem, waveK, lineFrom, lineEl, orb, orbMode, orbDir, orbAng, orbK, bx, by, bvx, bvy, btrem;
  let frameCol, frameW, frameStart, frameEl, frameJit, frameDur, frags, fragN, fragDir, fragForce, fragT, fragLife, misreg, misregT, fortJ, grainL, typeT;
  let TT, LI, FO, KE, FR, TX, BA, last, leaveT, keyTiltA;
  const PT = Array.from({ length: 160 }, () => ({ on: false }));
  const SC = Array.from({ length: 6 }, () => ({ on: false }));
  const sideOf = [0, 1, 2, 3];   // qual lado do quadro cada pedaço da moldura desenha (na ordem em que entrou)

  function reset() {
    pal = 0; palT = -9; palLife = 1e9; word = mode === 'festa' ? 1 : 0; prevWord = word; flipT = -9; lastChordT = -99; chordLive = false; lastClockT = -9; pendingSwitch = false;
    counts = { kicks: 0, basses: 0, hats: 0, snares: 0, percs: 0, chords: 0, echoes: 0, flips: 0, notes: 0, colors: 0 };
    tStyle = 0; dType = 0; letEl = 0; shocks = []; press = new Float32Array(NK).fill(-9); curKey = 0; keyCol = new Uint8Array(NK); keyFrom = 0; keyEl = 0; keyTilt = 0; keyTiltA = new Float32Array(NK); pressLife = 0.45;
    ghostT = -9; ghostLife = 1; ghostLay = 0; ghostN = 0; ghostSw = 0; ghostSk = 0;
    waveA = 1; waveAT = 1; waveShape = 0; waveDir = 1; wavePh = 0; waveTrem = 0; waveK = 1; lineFrom = 0; lineEl = 0; orb = 0; orbMode = 0; orbDir = 1; orbAng = 0; orbK = 6; bx = 0; by = 0; bvx = 0; bvy = 0; btrem = 0;
    frameCol = 0; frameW = 1; frameStart = 0; frameEl = 0; frameJit = 0; frameDur = 0.5; frags = []; fragN = 0; fragDir = 0; fragForce = 0; fragT = -9; fragLife = 1; misreg = 0; misregT = 0;
    fortJ = new Float32Array(9).fill(-9); grainL = 0; typeT = -9;
    TT = units(16); LI = units(NL); FO = units(9); KE = units(NK); FR = units(5); TX = { n: 0 }; BA = units(1);
    last = { kick: -99, bass: -99, chord: -99, snare: -99, hat: -99, perc: -99 }; leaveT = { kick: 0, bass: 0, chord: 0, snare: 0, hat: 0, perc: 0 };
    for (const p of PT) p.on = false; for (const s of SC) s.on = false;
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
  const textAll = () => '5 DE DEZEMBRO\n' + msg.toUpperCase() + '\n05.12';

  // ---------- instrumentos: cada um traz a sua parte ----------
  function kick(v, c) {
    const t = now(); counts.kicks++; last.kick = t;
    tStyle = st5(c.color); dType = st5(c.shape); letEl = c.contour;
    if (TT.n < WORDS[word].replace(/ /g, '').length) add(TT, t);               // uma letra por batida
    else { shocks.push({ t0: t, v: (0.55 + 0.45 * v) * intensity, dir: st5(c.sweep), el: c.contour, life: ANC(c.decay, [0.18, 0.35, 0.6, 1.1, 2]), frag: c.dist }); if (shocks.length > 6) shocks.shift(); }
    if (KE.n) { press[curKey % Math.min(KE.n, NY)] = t; curKey += 1 + (c.sweep > 0.6 ? 2 : 0); counts.notes++; }
    if (FO.n) fortJ[counts.kicks % FO.n] = t;
  }
  function bass(v, c) {
    const t = now(); counts.basses++; last.bass = t;
    lineFrom = st5(c.sweep); lineEl = c.contour;
    add(LI, t);                                                                 // uma linha por nota
    if (LI.n >= 8) add(FO, t);                                                  // com as ondas formadas, FORTALEZA
    waveAT = Math.min(3, waveAT + (0.5 + 0.8 * v) * intensity); waveShape = st5(c.shape); waveDir = c.color > 0.5 ? -1 : 1;
    waveK = ANC(c.decay, [3, 1.8, 1, 0.55, 0.3]); waveTrem = Math.max(waveTrem, c.dist);
    orb = Math.min(2, orb + (0.5 + 0.8 * v) * intensity); orbMode = st5(c.sweep); orbDir = waveDir; orbK = ANC(c.contour, [14, 9, 6, 3.5, 2]); btrem = Math.max(btrem, c.dist);
  }
  function chord(v, c) {
    const t = now(); counts.chords++; last.chord = t; lastChordT = t; chordLive = true;
    if (mode === 'auto' && word !== 1) setWord(1);
    const n = 3 + Math.round(c.shape * 3), col = st5(c.color);
    keyFrom = st5(c.sweep); keyEl = c.contour; keyTilt = c.dist; pressLife = ANC(c.decay, [0.15, 0.3, 0.45, 0.9, 1.6]);
    for (let i = 0; i < n; i++) { const k = KE.n; if (add(KE, t + i * 0.05)) { keyCol[k] = col; keyTiltA[k] = (R() - 0.5) * c.dist * 0.5; } }
    // toca o acorde (três teclas)
    const top = Math.max(1, KE.n), root = (R() * Math.max(1, top - 4)) | 0; for (const k of [0, 2, 4]) if (root + k < KE.n) press[root + k] = t; counts.notes += 3;
    if (TT.n) { ghostLay = col; ghostN = Math.min(2, 1 + Math.round(c.shape)); ghostT = t; ghostLife = ANC(c.decay, [0.4, 0.8, 1.6, 3, 6]); ghostSw = c.sweep; ghostSk = c.dist; }
  }
  function snare(v, c) {
    const t = now(); counts.snares++; last.snare = t;
    if (FR.n < 5) {   // a moldura: um lado por batida, depois o papel
      frameCol = st5(c.color); frameW = 1 + c.shape * 3; frameStart = st5(c.sweep); frameEl = c.contour; frameJit = c.dist; frameDur = ANC(c.decay, [0.12, 0.25, 0.45, 0.8, 1.3]);
      if (frameStart === 4 && FR.n < 4) { while (FR.n < 4) { sideOf[FR.n] = FR.n; add(FR, t); } }   // SWEEP no fim: os quatro lados de uma vez
      else { if (FR.n < 4) sideOf[FR.n] = (FR.n + frameStart) % 4; add(FR, t); }
      return;
    }
    // quadro pronto: troca de tinta e pedaços
    const org = st5(c.color);
    if (org === 0) pal = (pal + 1) % PALS.length; else if (org === 1) pal = LIGHTP.filter((i) => i !== pal)[(R() * 3) | 0]; else if (org === 2) pal = DARKP.find((i) => i !== pal) ?? 1; else if (org === 3) pal = pal === 5 ? 0 : 5; else pal = (pal + 1 + ((R() * (PALS.length - 1)) | 0)) % PALS.length;
    palT = t; palLife = ANC(c.decay, [0.35, 0.9, 1e9, 1e9, 1e9]); counts.colors++;
    fragN = 2 + Math.round(c.shape * 4); fragDir = st5(c.sweep); fragForce = (0.4 + c.contour * 1.6) * (0.6 + 0.4 * v) * intensity; fragT = t; fragLife = ANC(c.decay, [0.3, 0.6, 1.2, 2.4, 4]);
    frags = []; for (let i = 0; i < fragN * fragN; i++) frags.push({ a: R() * TAU, r: R(), rot: (R() - 0.5) * 0.4 });
    misreg = Math.max(misreg, (2 + c.dist * 14) * persp); misregT = R() * TAU;
  }
  function hat(v, c) {
    const t = now(); counts.hats++; last.hat = t;
    grainL = Math.min(1, grainL + 0.07);
    TX.n = Math.min(textAll().length, TX.n + 1 + (v > 0.6 ? 1 : 0)); typeT = t;   // datilografa
    spark(v, c, t);
  }
  // micropartículas (das letras do título, ou do cursor do texto)
  function spark(v, c, t) {
    const n = Math.round((2 + 7 * v) * (0.5 + 0.5 * intensity)), kind = st5(c.color), mode5 = st5(c.sweep), life = ANC(c.decay, [0.3, 0.55, 0.9, 1.6, 3]);
    for (let i = 0; i < n; i++) {
      const p = PT.find((q) => !q.on); if (!p) break;
      const src = letters.length && TT.n ? letters[(R() * Math.min(TT.n, letters.length)) | 0] : { x: cursor[0], y: cursor[1], h: 30 };
      p.on = true; p.born = t; p.life = life * (0.7 + R() * 0.6); p.kind = kind; p.mode = mode5; p.x = src.x + (R() - 0.5) * src.h * 0.5; p.y = src.y - src.h * (0.2 + R() * 0.6);
      const a = R() * TAU, sp = (60 + R() * 160) * (1 + c.dist * 1.5);
      p.vx = Math.cos(a) * sp; p.vy = Math.sin(a) * sp; if (mode5 === 1) { p.vx *= 0.3; p.vy = -Math.abs(p.vy) - 80; } else if (mode5 === 2) { p.vx = (R() < 0.5 ? -1 : 1) * (120 + R() * 200); p.vy *= 0.25; } else if (mode5 === 3) { p.ox = p.x; p.oy = p.y; p.ang = a; p.rad = 4; }
      p.s = (2 + R() * 3) * (1 + c.shape * 1.6); p.vib = c.contour; p.c = (R() * 4) | 0; p.rot = R() * TAU;
    }
  }
  function perc(v, c) {
    const t = now(); counts.percs++; last.perc = t;
    if (!BA.n) { add(BA, t); return; }                                          // o primeiro traz o "05 anos"
    const s = SC.find((q) => !q.on) || SC.reduce((a, b) => (a.born < b.born ? a : b));
    const fam = st5(c.color), side = R() < 0.5;
    s.on = true; s.born = t; s.life = ANC(c.decay, [1, 2, 3.5, 6, 10]); s.kind = fam ? [0, 1, 2, 3][fam - 1] + (fam === 4 && R() < 0.5 ? 1 : 0) : (R() * 5) | 0; s.r = (0.03 + 0.035 * c.shape + 0.012 * v) * Math.min(L0.W, L0.H);
    s.x = side ? L0.px + L0.pw * (0.05 + R() * 0.25) : L0.px + L0.pw * (0.7 + R() * 0.25); s.y = L0.py + L0.ph * (0.12 + R() * 0.76);
    s.vx = [0, 0, 1, -1, 0][st5(c.sweep)] * 30; s.vy = [-20, 25, 0, 0, -45][st5(c.sweep)]; s.rot = (R() - 0.5) * 0.6; s.vr = (R() - 0.5) * (0.5 + c.contour * 3); s.wob = c.contour; s.sk = c.dist; s.c = (R() * 4) | 0;
  }
  function echo(type, v, c) {   // réplicas de delay/reverb: mexem, não montam
    counts.echoes++;
    if (type === 'kick') { if (TT.n) { shocks.push({ t0: now(), v: v * 0.4 * intensity, dir: st5(c.sweep), el: c.contour, life: 0.3, frag: 0 }); if (shocks.length > 6) shocks.shift(); } }
    else if (type === 'bass') { waveAT = Math.min(3, waveAT + 0.2 * v); orb = Math.min(2, orb + 0.15 * v); }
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
    const idle = clamp(16 * beatLen(), 6, 12), step = 0.25 * beatLen();
    const go = (role, fn) => { if (t - last[role] > idle && t - leaveT[role] > step) { leaveT[role] = t; fn(); } };
    go('kick', () => remove(TT, t));
    go('bass', () => { if (!remove(FO, t)) remove(LI, t); });
    go('chord', () => { remove(KE, t); remove(KE, t); });
    go('snare', () => { if (remove(FR, t) && FR.n < 5) { pal = 0; frags = []; } });
    go('hat', () => { TX.n = Math.max(0, TX.n - 3); grainL = Math.max(0, grainL - 0.05); });
    go('perc', () => remove(BA, t));
  }

  // ---------- desenho ----------
  const L0 = { W: 1, H: 1, tx: 0, ty: 0, tw: 1, th: 1, px: 0, py: 0, pw: 1, ph: 1, bx: 0, by: 0, bw: 1, bh: 1, port: false };
  let letters = [];
  const cursor = [0, 0];
  const metrics = new Map();
  function letterW(ctx, ch, size) { const k = ch + '|' + size; let w = metrics.get(k); if (w == null) { ctx.font = `${size}px ${TITLE}`; w = ctx.measureText(ch).width; metrics.set(k, w); } return w; }
  function layout(W, H) {
    const port = H > W * 1.05, m = Math.min(W, H) * 0.035;
    L0.W = W; L0.H = H; L0.port = port;
    L0.tx = m; L0.ty = m; L0.tw = W - 2 * m; L0.th = H * (port ? 0.2 : 0.19);
    L0.px = m; L0.py = L0.ty + L0.th + H * 0.035; L0.pw = W - 2 * m; L0.ph = H * (port ? 0.5 : 0.53);
    L0.bx = m; L0.by = L0.py + L0.ph + H * 0.025; L0.bw = W - 2 * m; L0.bh = H - m - L0.by;
    cursor[0] = L0.bx + L0.bw * 0.1; cursor[1] = L0.by + L0.bh * 0.6;
  }
  // as letras de uma palavra no espaço do título (uma ou duas linhas); os espaços não contam como letra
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
  function shockAt(i, n, t, s) {
    const u = n > 1 ? i / (n - 1) : 0.5, d = s.dir === 0 ? Math.abs(u - 0.5) * 2 : s.dir === 1 ? u : s.dir === 2 ? 1 - u : s.dir === 3 ? (i % 2) * 0.5 : Math.sin(u * Math.PI);
    const k = t - s.t0 - d * 0.16; if (k < 0) return 0;
    const amp = Math.exp(-k * 3 / s.life);
    return s.v * amp * (s.el > 0.05 ? Math.cos(k * (9 + s.el * 16)) : 1);
  }
  function drawGlyph(ctx, P, L, a, style, fragAmt) {
    ctx.save();
    ctx.translate(L.x, L.y);
    let sx = 1, sy = 1, sk = 0, dy = 0;
    if (dType === 0) { sx = sy = 1 + a * 0.35; }
    else if (dType === 1) { sy = 1 + a * 0.6; sx = 1 - a * 0.18; }
    else if (dType === 2) { sk = a * 0.5; }
    else if (dType === 3) { dy = -a * L.h * 0.3; }
    else { sy = 1 + a * 0.55; }
    if (dType === 4) { ctx.translate(0, -L.h); ctx.scale(1, sy); ctx.translate(0, L.h); } else ctx.translate(0, dy);
    ctx.transform(sx, 0, -sk - (L.skew || 0), dType === 4 ? 1 : sy, 0, 0);
    ctx.font = `${L.size}px ${TITLE}`; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    const paint = (dx, dy2) => {
      if (style === 1) { ctx.lineWidth = Math.max(2, L.size * 0.035); ctx.strokeStyle = P.ink; ctx.strokeText(L.ch, dx, dy2); return; }
      ctx.fillStyle = style === 3 ? fillPat('stripe', P.ink, ctx) : style === 4 ? fillPat('dot', P.ink, ctx) : P.ink;
      ctx.fillText(L.ch, dx, dy2);
    };
    if (style === 2) { ctx.fillStyle = P.p2; ctx.fillText(L.ch, L.size * 0.035 * persp, L.size * 0.03 * persp); }
    if (fragAmt > 0.02) {
      for (let s = 0; s < 3; s++) { ctx.save(); ctx.beginPath(); ctx.rect(-L.w, -L.h * (1 - s / 3) - 2, L.w * 2, L.h / 3 + 2); ctx.clip(); paint((s - 1) * fragAmt * L.w * 0.35, 0); ctx.restore(); }
    } else paint(0, 0);
    ctx.restore();
  }
  // a entrada de uma letra: cai do alto com mola (CONTOUR do kick); a saída encolhe
  function withEntry(ctx, L, k, out, fn) {
    if (k >= 1) return fn();
    if (k <= 0.001) return;
    ctx.save();
    if (out) { ctx.translate(L.x, L.y - L.h / 2); ctx.scale(k, k); ctx.translate(-L.x, -(L.y - L.h / 2)); }
    else ctx.translate(0, -(1 - spring(k, letEl)) * L.h * 0.9);
    fn(); ctx.restore();
  }
  function drawTitle(ctx, P, t, vis) {
    const sp = 1 + (vis.artic || 0) * 0.15;
    wordLetters(ctx, word, letters);
    for (const L of letters) { L.x = L0.tx + L0.tw / 2 + (L.x - L0.tx - L0.tw / 2) * sp; L.skew = (vis.geom || 0) * 0.3; }
    const n = letters.length, fl = t - flipT, flipping = fl < 0.9;
    const vis1 = (i) => shown(TT, i, t, 0.45);
    // as cópias do acorde (atrás, no máximo duas)
    const ga = t - ghostT;
    if (ghostN && ga < ghostLife + 0.4) {
      const fade = ga > ghostLife ? 1 - (ga - ghostLife) / 0.4 : 1;
      for (let g = ghostN; g >= 1; g--) {
        ctx.save();
        const off = g * L0.th * 0.34 * persp, wv = ghostSw > 0.05 ? Math.sin(t * 3 + g) * ghostSw * L0.th * 0.1 : 0;
        if (ghostLay === 0) ctx.translate(0, off + wv);
        else if (ghostLay === 1) ctx.translate((g % 2 ? -1 : 1) * L0.tw * 0.03, off * 0.8 + wv);
        else if (ghostLay === 2) { ctx.translate(L0.W / 2, L0.ty + L0.th); ctx.rotate((g % 2 ? 1 : -1) * 0.08 * g + wv * 0.002); ctx.translate(-L0.W / 2, -L0.ty - L0.th); }
        else if (ghostLay === 3) ctx.translate(g * L0.tw * 0.035, off * 0.75 + wv);
        else { const s = 1 + g * 0.1; ctx.translate(L0.W / 2, L0.ty + L0.th / 2); ctx.scale(s, s); ctx.translate(-L0.W / 2, -L0.ty - L0.th / 2); }
        if (ghostSk > 0.05) ctx.transform(1, 0, -ghostSk * 0.4, 1, 0, 0);
        const Pg = { ...P, ink: [P.p2, P.blu][g % 2] };
        for (let i = 0; i < n; i++) { if (i >= TT.n || i / n > fade) continue; drawGlyph(ctx, Pg, letters[i], 0, 0, 0); }
        ctx.restore();
      }
    } else ghostN = 0;
    const mr = misreg;
    for (let pass = mr > 0.5 ? 0 : 1; pass < 2; pass++) {
      const Pp = pass === 0 ? { ...P, ink: P.p2 } : P;
      if (pass === 0) { ctx.save(); ctx.translate(Math.cos(misregT) * mr, Math.sin(misregT) * mr); }
      if (flipping) {
        if (prevWord !== word) wordLetters(ctx, prevWord, OLD);
        for (let i = 0; i < Math.max(n, OLD.length); i++) {
          const p = clamp((fl - i * 0.035) / 0.36, 0, 1), L = p < 0.5 ? OLD[i] : letters[i];
          if (!L || vis1(i) <= 0) continue;
          ctx.save(); ctx.translate(0, L.y - L.h / 2); ctx.scale(1, Math.max(0.02, Math.abs(Math.cos(p * Math.PI)))); ctx.translate(0, -(L.y - L.h / 2));
          drawGlyph(ctx, Pp, L, 0, pass ? tStyle : 0, 0); ctx.restore();
        }
      } else {
        for (let i = 0; i < n; i++) {
          const k = vis1(i); if (k <= 0) continue;
          let a = 0, fr = 0; for (const s of shocks) { const v = shockAt(i, n, t, s); a += v; fr = Math.max(fr, s.frag * Math.abs(v)); }
          withEntry(ctx, letters[i], k, isOut(TT, i), () => drawGlyph(ctx, Pp, letters[i], a, pass ? tStyle : 0, pass ? fr : 0));
        }
      }
      if (pass === 0) ctx.restore();
    }
  }
  // o "05 anos": entra com um pulo (primeiro PERC) e gira e orbita com o baixo
  function drawBadge(ctx, P, t, dt) {
    const k = shown(BA, 0, t, 0.5); if (k <= 0) return;
    const ax = L0.px + L0.pw * (L0.port ? 0.66 : 0.74), ay = L0.py + L0.th * 0.08, r = L0.th * 0.35 * orb;
    let tx = 0, ty = 0; const a = orbAng;
    if (orbMode === 0) { tx = Math.cos(a) * r; ty = Math.sin(a) * r * 0.6; } else if (orbMode === 1) { tx = Math.sin(a) * r; ty = Math.sin(a * 2) * r * 0.4; }
    else if (orbMode === 2) { tx = Math.sin(a) * r * 1.4; } else if (orbMode === 3) { ty = -Math.abs(Math.sin(a)) * r; } else { const rr = r * (0.5 + 0.5 * Math.sin(a * 0.5)); tx = Math.cos(a) * rr; ty = Math.sin(a) * rr; }
    bvx += (orbK * orbK * (tx - bx) - 2 * orbK * 0.35 * bvx) * dt; bvy += (orbK * orbK * (ty - by) - 2 * orbK * 0.35 * bvy) * dt; bx += bvx * dt; by += bvy * dt;
    const jit = btrem > 0.02 ? btrem * 6 : 0, size = Math.min(L0.th * 0.68, L0.pw * 0.09) * (isOut(BA, 0) ? k : spring(k, 0.6));
    if (size < 1) return;
    const dk = dark(P);
    ctx.save(); ctx.translate(ax + bx + (R() - 0.5) * jit, ay + by + (R() - 0.5) * jit); ctx.rotate(-0.14 + Math.sin(orbAng * 0.5) * 0.25 * Math.min(1, orb) * orbDir);
    ctx.font = `${size}px ${SCRIPT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    ctx.lineWidth = size * 0.16; ctx.strokeStyle = dk; ctx.strokeText('05 anos', size * 0.04, size * 0.06); ctx.fillStyle = dk; ctx.fillText('05 anos', size * 0.04, size * 0.06);
    ctx.lineWidth = size * 0.07; ctx.strokeText('05 anos', 0, 0); ctx.fillStyle = P.cream; ctx.fillText('05 anos', 0, 0);
    ctx.restore();
  }
  const wf = (x) => { const s = waveShape; if (s === 0) return Math.sin(x); if (s === 1) return (2 / Math.PI) * Math.asin(Math.sin(x)); if (s === 2) return Math.tanh(Math.sin(x) * 3); if (s === 3) return ((x / TAU) % 1 + 1) % 1 * 2 - 1; return Math.sin(x) * 0.6 + Math.sin(x * 2.3 + 1) * 0.4; };
  // o quadro (num canvas próprio, transparente, pra poder se partir em pedaços)
  const PC = mk(2, 2); let pctx = PC.getContext('2d'), grainPat = null;
  function panelContent(P, t, W, H, vis) {
    const g = pctx;
    g.clearRect(0, 0, W, H);
    const paper = shown(FR, 4, t, 0.6);
    if (paper > 0) { g.globalAlpha = paper; g.fillStyle = P.cream; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
    const A = waveA * (0.7 + 0.3 * persp) * (1 + (vis.persp || 0) * 0.5), ph = wavePh, trem = waveTrem;
    // as linhas onduladas: verdes embaixo (à esquerda), azuis em cima (à direita); cada uma se desenha ao entrar
    g.lineCap = 'round';
    for (let k = 0; k < NL; k++) {
      const e = shown(LI, k, t, 0.7); if (e <= 0) continue;
      const green = k % 2 === 0, j = k >> 1, prog = isOut(LI, k) ? 1 : spring(e, lineEl), alpha = isOut(LI, k) ? e : 1;
      if (green && j >= NG) continue; if (!green && j >= NB) continue;
      g.strokeStyle = green ? P.grn : P.blu; g.lineWidth = Math.max(1.4, H * (green ? 0.008 : 0.006)); g.globalAlpha = alpha;
      const x0 = green ? 0 : 0.5, x1 = green ? 0.62 : 1, y0 = green ? 0.56 + j * 0.034 : 0.04 + j * 0.03;
      // de onde a linha se desenha (SWEEP do baixo): esquerda, direita, do meio, das pontas, aos saltos
      let u0 = 0, u1 = 1;
      if (lineFrom === 0) u1 = prog; else if (lineFrom === 1) u0 = 1 - prog; else if (lineFrom === 2) { u0 = 0.5 - prog / 2; u1 = 0.5 + prog / 2; } else if (lineFrom === 3) { u0 = 0; u1 = Math.min(1, prog * 1.2); } else { u1 = Math.round(prog * 6) / 6; }
      g.beginPath();
      for (let i = 0; i <= 36; i++) {
        const u = u0 + (u1 - u0) * i / 36, y = (y0 + (green ? 0.045 : 0.032) * wf(u * (green ? 7 : 9) + (green ? -1 : 1) * ph * waveDir + j * 0.22) * A * (green ? 1 : 0.4 + u)) * H + (trem > 0.02 ? (R() - 0.5) * trem * 3 : 0);
        const x = (x0 + u * (x1 - x0)) * W; if (i) g.lineTo(x, y); else g.moveTo(x, y);
      }
      g.stroke();
    }
    g.globalAlpha = 1;
    // os teclados: amarelo (de cima à esquerda pra direita) e creme (de baixo pra direita)
    keyboard(g, W, H, P, [-0.05, 0.1], [1.05, 0.66], 0.3, 0, NY, P.yel, t, vis);
    keyboard(g, W, H, P, [0.3, 1.12], [1.08, 0.5], 0.27, NY, NC, P.cream, t, vis);
  }
  function keyboard(g, W, H, P, a, b, wid, off, N, col, t, vis) {
    const ax = a[0] * W, ay = a[1] * H, bx2 = b[0] * W, by2 = b[1] * H, L = Math.hypot(bx2 - ax, by2 - ay), ux = (bx2 - ax) / L, uy = (by2 - ay) / L, vx = -uy, vy = ux, hw = wid * H / 2;
    const kw = L / N, mag = vis.magnet || 0, cols = [col, P.blu, P.grn, P.p2, P.cream];
    g.lineWidth = Math.max(1, H * 0.004); g.strokeStyle = P.ink;
    const vis2 = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      const id = off + i, e = shown(KE, id, t, 0.5); vis2[i] = e; if (e <= 0) continue;
      const out = isOut(KE, id), k = out ? e : spring(e, keyEl);
      const p = t - press[id], down = (p >= 0 && p < pressLife ? 1 - p / pressLife : 0) + (mag > 0.2 && (i + ((t * 4) | 0)) % 7 === 0 ? mag * 0.5 : 0);
      // de onde a tecla entra (SWEEP do acorde): de cima, de baixo, da esquerda, da direita, girando
      let ex2 = 0, ey2 = 0, rot = keyTiltA[id] || 0;
      if (keyFrom === 0) { ex2 = -vx * hw * 2 * (1 - k); ey2 = -vy * hw * 2 * (1 - k); } else if (keyFrom === 1) { ex2 = vx * hw * 2 * (1 - k); ey2 = vy * hw * 2 * (1 - k); }
      else if (keyFrom === 2) { ex2 = -ux * L * 0.3 * (1 - k); ey2 = -uy * L * 0.3 * (1 - k); } else if (keyFrom === 3) { ex2 = ux * L * 0.3 * (1 - k); ey2 = uy * L * 0.3 * (1 - k); } else rot += (1 - k) * 2.5;
      const s0 = i * kw, s1 = s0 + kw, sink = down * hw * 0.12, cx = ax + ux * (s0 + kw / 2), cy = ay + uy * (s0 + kw / 2);
      g.save(); g.translate(cx + ex2, cy + ey2); if (rot) g.rotate(rot); if (keyFrom === 4 || out) g.scale(Math.max(0.05, k), Math.max(0.05, k));
      g.beginPath(); const h0 = kw / 2;
      g.moveTo(-ux * h0 + vx * (-hw + sink), -uy * h0 + vy * (-hw + sink)); g.lineTo(ux * h0 + vx * (-hw + sink), uy * h0 + vy * (-hw + sink)); g.lineTo(ux * h0 + vx * hw, uy * h0 + vy * hw); g.lineTo(-ux * h0 + vx * hw, -uy * h0 + vy * hw); g.closePath();
      g.fillStyle = down > 0.05 ? P.p2 : cols[keyCol[id] || 0]; g.fill(); g.stroke(); g.restore();
    }
    g.fillStyle = P.ink;
    for (let i = 1; i < N; i++) {
      const m = i % 7; if (m === 3 || m === 0) continue;
      const e = Math.min(vis2[i - 1], vis2[i]); if (e < 0.6) continue;      // a preta só entra com as duas brancas
      const s = i * kw, bwid = kw * 0.32;
      g.beginPath(); g.moveTo(ax + ux * (s - bwid) + vx * -hw, ay + uy * (s - bwid) + vy * -hw); g.lineTo(ax + ux * (s + bwid) + vx * -hw, ay + uy * (s + bwid) + vy * -hw);
      g.lineTo(ax + ux * (s + bwid) + vx * hw * 0.15, ay + uy * (s + bwid) + vy * hw * 0.15); g.lineTo(ax + ux * (s - bwid) + vx * hw * 0.15, ay + uy * (s - bwid) + vy * hw * 0.15); g.closePath(); g.fill();
    }
  }
  function drawPanel(ctx, P, t, S, vis) {
    const pw = L0.pw, ph = L0.ph, D = S.DPR, cw = Math.max(2, Math.round(pw * D)), chh = Math.max(2, Math.round(ph * D));
    if (PC.width !== cw || PC.height !== chh) { PC.width = cw; PC.height = chh; pctx = PC.getContext('2d'); }
    pctx.setTransform(D, 0, 0, D, 0, 0);
    panelContent(P, t, pw, ph, vis);
    const fa = t - fragT, fr = FR.n >= 5 && fa < fragLife ? Math.pow(1 - fa / fragLife, 2) * fragForce : 0;
    if (fr > 0.01 && fragN > 1) {   // partido em pedaços (a caixa, com o quadro pronto), que voltam
      const n = fragN, tw = pw / n, th = ph / n;
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        const f = frags[j * n + i] || { a: 0, r: 0, rot: 0 }, cx = (i + 0.5) / n - 0.5, cy = (j + 0.5) / n - 0.5;
        let dx = 0, dy = 0;
        if (fragDir === 0) { dx = cx; dy = cy; } else if (fragDir === 1) dx = (j % 2 ? 1 : -1) * 0.5; else if (fragDir === 2) dy = (i % 2 ? 1 : -1) * 0.5; else if (fragDir === 3) { dx = cx + cy; dy = cy - cx; } else { dx = Math.cos(f.a) * 0.5; dy = Math.sin(f.a) * 0.5; }
        const ox = dx * pw * 0.12 * fr * (0.6 + f.r), oy = dy * ph * 0.12 * fr * (0.6 + f.r);
        ctx.save(); ctx.translate(L0.px + (i + 0.5) * tw + ox, L0.py + (j + 0.5) * th + oy); ctx.rotate(f.rot * fr * (fragDir === 4 ? 2 : 0.5));
        ctx.drawImage(PC, i * tw * D, j * th * D, tw * D, th * D, -tw / 2, -th / 2, tw, th); ctx.restore();
      }
    } else ctx.drawImage(PC, 0, 0, cw, chh, L0.px, L0.py, pw, ph);
    // a moldura: cada lado se desenha (do canto, na ordem do SWEEP), com mola e tremor
    const fc = [P.ink, P.p2, P.blu, P.grn, P.ink][frameCol], lw = Math.max(1.5, Math.min(L0.W, L0.H) * 0.004 * frameW), x0 = L0.px, y0 = L0.py, x1 = x0 + pw, y1 = y0 + ph;
    const SIDES = [[x0, y0, x1, y0], [x1, y0, x1, y1], [x1, y1, x0, y1], [x0, y1, x0, y0]];
    ctx.strokeStyle = fc; ctx.lineWidth = lw; ctx.lineCap = 'square';
    for (let s = 0; s < 4; s++) {
      const e = shown(FR, s, t, frameDur); if (e <= 0) continue;
      const sd = SIDES[sideOf[s]], k = isOut(FR, s) ? e : spring(e, frameEl), jt = frameJit > 0.02 ? frameJit * 4 : 0;
      const ex2 = sd[0] + (sd[2] - sd[0]) * k, ey2 = sd[1] + (sd[3] - sd[1]) * k;
      ctx.beginPath(); ctx.moveTo(sd[0] + (R() - 0.5) * jt, sd[1] + (R() - 0.5) * jt); ctx.lineTo(ex2 + (R() - 0.5) * jt, ey2 + (R() - 0.5) * jt); ctx.stroke();
      if (frameW > 2.5) { ctx.save(); ctx.lineWidth = lw * 0.35; const o = lw * 1.8, nx = sd[1] === sd[3] ? 0 : (sd[0] === x0 ? -o : o), ny = sd[1] === sd[3] ? (sd[1] === y0 ? -o : o) : 0; ctx.beginPath(); ctx.moveTo(sd[0] + nx, sd[1] + ny); ctx.lineTo(ex2 + nx, ey2 + ny); ctx.stroke(); ctx.restore(); }   // fio duplo
    }
    const sp = shown(FR, 4, t, 0.6);
    if (sp > 0) {   // os recortes de ruído, com o papel
      const sw = Math.max(18, pw * 0.07), sh = Math.max(5, ph * 0.018);
      ctx.globalAlpha = sp;
      for (let k = 0; k < 5; k++) { const x = L0.px + pw * (0.06 + k * 0.2); ctx.drawImage(speck, x, L0.py - sh / 2, sw, sh); ctx.drawImage(speck, x + pw * 0.07, L0.py + ph - sh / 2, sw, sh); }
      ctx.globalAlpha = 1;
    }
  }
  // FORTALEZA montada na onda: entra letra a letra (baixo), pula com o kick
  function drawFortaleza(ctx, P, t) {
    let w100 = 0; for (const ch of FORT) w100 += letterW(ctx, ch, 100);
    const target = L0.pw * (L0.port ? 0.86 : 0.56), size = Math.floor(Math.min(L0.ph * 0.3, target / (w100 / 100 * 1.1)));
    const x0 = L0.px + L0.pw * 0.05, yb = L0.py + L0.ph * 0.88, A = L0.ph * 0.05 * waveA, kk = 1.6, dk = dark(P);
    ctx.font = `${size}px ${TITLE}`; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.lineJoin = 'round';
    let x = x0;
    for (let i = 0; i < 9; i++) {
      const cw = letterW(ctx, FORT[i], size) * 1.1, cx = x + cw / 2; x += cw;
      const e = shown(FO, i, t, 0.5); if (e <= 0) continue;
      const sc = isOut(FO, i) ? e : spring(e, 0.6), u = (cx - x0) / target;
      const ph2 = u * kk * TAU * 0.5 - wavePh * waveDir, y = yb + wf(ph2) * A, dydx = (wf(ph2 + 0.05) - wf(ph2 - 0.05)) / 0.1 * A * (kk * Math.PI) / target;
      const j = t - fortJ[i], jump = j >= 0 && j < 0.5 ? Math.sin(j / 0.5 * Math.PI) * size * 0.4 * intensity : 0;
      ctx.save(); ctx.translate(cx, y - jump - size * 0.35); ctx.scale(sc, sc); ctx.translate(0, size * 0.35); ctx.rotate(Math.atan(dydx) * 0.8);
      ctx.fillStyle = dk; ctx.fillText(FORT[i], size * 0.05 * persp, size * 0.05 * persp);
      ctx.lineWidth = size * 0.06; ctx.strokeStyle = dk; ctx.strokeText(FORT[i], 0, 0); ctx.fillStyle = P.yel; ctx.fillText(FORT[i], 0, 0);
      ctx.restore();
    }
  }
  // 5 DE DEZEMBRO, a mensagem e 05.12, datilografados pelo hi-hat (com o cursor piscando)
  function drawBottom(ctx, P, t) {
    const bh = L0.bh, x = L0.bx, y = L0.by;
    if (bh < 10) return;
    const big = Math.min(bh * 0.62, L0.bw * (L0.port ? 0.11 : 0.075)), small = Math.max(10, Math.min(bh * 0.24, big * 0.42));
    const all = textAll(), parts = all.split('\n'), n = TX.n;
    const d = parts[0].slice(0, Math.min(n, parts[0].length)), m = parts[1].slice(0, clamp(n - parts[0].length - 1, 0, parts[1].length)), f = parts[2].slice(0, clamp(n - parts[0].length - parts[1].length - 2, 0, 5));
    const pulse = shocks.length ? Math.max(0, ...shocks.map((s) => { const k = t - s.t0; return k >= 0 && k < 0.25 ? (1 - k / 0.25) * s.v : 0; })) : 0;
    const blink = n < all.length && t - typeT < 1.5 && Math.floor(t * 3) % 2 === 0;
    ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left'; ctx.fillStyle = P.ink;
    ctx.font = `${big}px ${TITLE}`; ctx.fillText(d, x, y + big * 0.86);
    let cx = x + ctx.measureText(d).width, cy = y + big * 0.86, ch = big * 0.74;
    if (m.length || n > parts[0].length) { ctx.font = `${small}px ${TITLE}`; ctx.fillText(m, x, y + big * 0.86 + small * 1.15, L0.bw * (L0.port ? 1 : 0.72)); cx = x + Math.min(ctx.measureText(m).width, L0.bw * (L0.port ? 1 : 0.72)); cy = y + big * 0.86 + small * 1.15; ch = small * 0.74; }
    if (f.length && !L0.port) { const s = big * 1.25 * (1 + pulse * 0.08); ctx.textAlign = 'right'; ctx.font = `${s}px ${TITLE}`; ctx.fillText(f, x + L0.bw, y + Math.min(bh * 0.95, s * 0.8)); ctx.textAlign = 'left'; }
    cursor[0] = cx; cursor[1] = cy;
    if (blink) ctx.fillRect(cx + ch * 0.12, cy - ch, ch * 0.5, ch);
  }
  function drawStickers(ctx, P, t, dt) {
    for (const s of SC) {
      if (!s.on) continue;
      const a = t - s.born; if (a > s.life) { s.on = false; continue; }
      s.x += s.vx * dt; s.y += s.vy * dt; s.rot += s.vr * dt;
      const k = a < 0.35 ? 1 + Math.sin(a / 0.35 * Math.PI) * 0.25 : a > s.life - 0.3 ? Math.max(0, (s.life - a) / 0.3) : 1, r = s.r * k * (a < 0.12 ? a / 0.12 : 1);
      if (r < 1) continue;
      const col = [P.yel, P.blu, P.grn, P.cream][s.c];
      ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.rot + (s.wob > 0.05 ? Math.sin(a * 8) * s.wob * 0.3 : 0)); if (s.sk > 0.05) ctx.transform(1, 0, -s.sk * 0.5, 1, 0, 0);
      ctx.lineWidth = Math.max(1.5, r * 0.08); ctx.strokeStyle = P.ink; ctx.lineJoin = 'round'; ctx.fillStyle = col; ctx.beginPath();
      if (s.kind === 0) { ctx.arc(0, 0, r, 0, TAU); ctx.fillStyle = P.ink; ctx.fill(); ctx.fillStyle = P.yel; ctx.beginPath(); ctx.arc(0, 0, r * 0.35, 0, TAU); ctx.fill(); ctx.fillStyle = P.ink; ctx.beginPath(); ctx.arc(0, 0, r * 0.06, 0, TAU); ctx.fill(); }
      else if (s.kind === 1) { for (let i = 0; i < 10; i++) { const aa = i / 10 * TAU - Math.PI / 2, rr = i % 2 ? r * 0.45 : r; ctx.lineTo(Math.cos(aa) * rr, Math.sin(aa) * rr); } ctx.closePath(); ctx.fill(); ctx.stroke(); }
      else if (s.kind === 2) { for (let i = 0; i < 24; i++) { const aa = i / 24 * TAU, rr = i % 2 ? r * 0.72 : r; ctx.lineTo(Math.cos(aa) * rr, Math.sin(aa) * rr); } ctx.closePath(); ctx.fill(); ctx.stroke(); }
      else if (s.kind === 3) { ctx.ellipse(-r * 0.25, r * 0.45, r * 0.38, r * 0.28, -0.4, 0, TAU); ctx.fill(); ctx.stroke(); ctx.fillStyle = P.ink; ctx.fillRect(r * 0.08, -r * 0.8, r * 0.1, r * 1.25); ctx.beginPath(); ctx.moveTo(r * 0.18, -r * 0.8); ctx.quadraticCurveTo(r * 0.8, -r * 0.5, r * 0.5, -r * 0.1); ctx.lineWidth = r * 0.1; ctx.stroke(); }
      else { ctx.moveTo(-r, 0); for (let i = 0; i <= 16; i++) { const u = i / 16; ctx.lineTo(-r + 2 * r * u, Math.sin(u * TAU * 1.5) * r * 0.25 - r * 0.2); } ctx.lineTo(r, r * 0.35); ctx.lineTo(-r, r * 0.35); ctx.closePath(); ctx.fill(); ctx.stroke(); }
      ctx.restore();
    }
  }
  function drawParticles(ctx, P, t, dt, vis) {
    const grav = 200 * (1 + (vis.gravity || 0)), cols = [P.ink, P.yel, P.cream, P.blu];
    for (const p of PT) {
      if (!p.on) continue;
      const a = t - p.born; if (a > p.life) { p.on = false; continue; }
      if (p.mode === 3) { p.ang += dt * 5; p.rad += dt * 90; p.x = p.ox + Math.cos(p.ang) * p.rad; p.y = p.oy + Math.sin(p.ang) * p.rad; }
      else { p.vy += (p.mode === 1 ? -20 : grav * 0.3) * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= Math.exp(-dt * 1.2); }
      const k = 1 - a / p.life, s = p.s * (p.mode === 4 ? 1 + a * 3 : 1) * (0.4 + 0.6 * k), jx = p.vib > 0.05 ? Math.sin(t * 40 + p.rot * 9) * p.vib * 3 : 0;
      ctx.fillStyle = cols[p.c]; ctx.strokeStyle = cols[p.c];
      const x = p.x + jx, y = p.y;
      if (p.kind === 0) { ctx.beginPath(); ctx.arc(x, y, s * 0.6, 0, TAU); ctx.fill(); }
      else if (p.kind === 1) ctx.fillRect(x - s / 2, y - s / 2, s, s);
      else if (p.kind === 2) { ctx.beginPath(); ctx.moveTo(x, y - s * 0.7); ctx.lineTo(x + s * 0.6, y + s * 0.5); ctx.lineTo(x - s * 0.6, y + s * 0.5); ctx.closePath(); ctx.fill(); }
      else if (p.kind === 3) { ctx.lineWidth = Math.max(1, s * 0.25); ctx.beginPath(); ctx.moveTo(x - Math.cos(p.rot) * s * 1.5, y - Math.sin(p.rot) * s * 1.5); ctx.lineTo(x + Math.cos(p.rot) * s * 1.5, y + Math.sin(p.rot) * s * 1.5); ctx.stroke(); }
      else { ctx.fillRect(x - s * 0.15, y - s * 0.7, s * 0.3, s * 1.4); ctx.fillRect(x - s * 0.7, y - s * 0.15, s * 1.4, s * 0.3); }
    }
  }

  const S = createStage(canvas, (dt, t) => {
    const ctx = S.ctx, vis = VIS();
    if (L0.W !== S.W || L0.H !== S.H) { layout(S.W, S.H); metrics.clear(); }
    chordLive = chordHeld(t);
    if (mode === 'auto' && word === 1 && !chordLive) { if (t - lastClockT < 2) pendingSwitch = true; else setWord(0); }
    if (palLife < 1e8 && t - palT > palLife) { palLife = 1e9; pal = 0; }
    leaving(t);
    waveA += (waveAT - waveA) * ex(4, dt); waveAT += (1 - waveAT) * ex(waveK, dt); wavePh += dt * (0.8 + waveA * 0.9) * (0.5 + 0.5 * intensity); waveTrem *= Math.exp(-dt * 0.6);
    orb *= Math.exp(-dt * waveK * 0.7); orbAng += dt * (1.4 + orb * 3) * orbDir; btrem *= Math.exp(-dt * 0.7); misreg *= Math.exp(-dt * 1.6);
    for (let i = shocks.length - 1; i >= 0; i--) if (t - shocks[i].t0 > shocks[i].life * 2.5 + 0.5) shocks.splice(i, 1);
    if (vis.frag > 0.05 && R() < vis.frag * dt * 10) spark(0.2 * vis.frag, { ...NEU }, t);   // LFO: micropartículas entre as notas
    const pi = vis.hue > 0.2 ? (pal + 1 + Math.round(vis.hue * 2)) % PALS.length : vis.hue < -0.2 ? (pal + 3) % PALS.length : pal, P = PALS[pi];
    ctx.fillStyle = P.bg; ctx.fillRect(0, 0, S.W, S.H);
    ctx.save();
    if (vis.pos || vis.rot || vis.scale) { ctx.translate(S.W / 2 + vis.pos * S.W * 0.03, S.H / 2); ctx.rotate(vis.rot * 0.05); ctx.scale(1 + vis.scale * 0.08, 1 + vis.scale * 0.08); ctx.translate(-S.W / 2, -S.H / 2); }
    drawPanel(ctx, P, t, S, vis);
    drawFortaleza(ctx, P, t);
    drawTitle(ctx, P, t, vis);
    drawBottom(ctx, P, t);
    drawStickers(ctx, P, t, dt);
    drawParticles(ctx, P, t, dt, vis);
    drawBadge(ctx, P, t, dt);
    ctx.restore();
    // o granulado da risografia (vem com o hi-hat)
    const ga = grainL * 0.9 + Math.min(0.1, (vis.frag || 0) * 0.3);
    if (ga > 0.01) { ctx.fillStyle = grainPat || (grainPat = ctx.createPattern(grain, 'repeat')); ctx.globalAlpha = Math.min(1, ga); ctx.fillRect(0, 0, S.W, S.H); ctx.globalAlpha = 1; }
  });
  reset();

  const state = () => {
    const parts = PT.reduce((n, p) => n + (p.on ? 1 : 0), 0), st = SC.reduce((n, s) => n + (s.on ? 1 : 0), 0);
    return { ...counts, word: WORDS[word], mode, chord: chordLive, palette: PALS[pal].name, style: tStyle, deform: dType,
      built: { titulo: TT.n, linhas: LI.n, fortaleza: FO.n, teclas: KE.n, moldura: FR.n, texto: TX.n, granulado: +grainL.toFixed(2), selo: BA.n },
      ghosts: ghostN, wave: +waveA.toFixed(2), orb: +orb.toFixed(2), particles: parts, stickers: st, fragments: fragN, message: msg, fonts: fontsOK, intensity, persp,
      objects: parts + st + TT.n + LI.n + FO.n + KE.n + FR.n, quality: +S.quality.toFixed(2) };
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
