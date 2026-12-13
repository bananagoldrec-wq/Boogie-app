/* SESSÃO 16 — BANANA GOLD · 03 ANOS · 23 DE DEZEMBRO · TRAUMA RJ: o flyer que se monta com a música.

   Referência: o flyer dos 3 anos da Banana Gold — fundo em degradê (preto em cima, vermelho, laranja,
   ocre embaixo), granulado de spray, o cacho de bananas amarelo com contorno preto e sombra pontilhada,
   BANANA GOLD / 03 ANOS numa letra larga e pesada, o lineup numa condensada creme, e o rodapé (data,
   TRAUMA RJ, endereço). O MESMO DIAGRAMA DA SESSÃO 6 (Festa Lá em Cima):

   COMEÇA SÓ COM O FUNDO. Cada som traz a sua parte; um som calado uns 4 compassos leva a parte dele
   embora, e ela volta quando o som volta. O MOVIMENTO É PRESO AO TEMPO: seco, na batida.
   - CHORD  O CACHO DE BANANAS aparece inteiro no primeiro acorde (o talo e as bananas), e cada ataque
            acende as bananas do acorde (cada banana é uma nota), na hora, com um tranco no cacho.
            Acorde da apresentação (padrão, fixo): trigs 1, 4 e 8 = DÓ MENOR; trig 14 = SI♭ MAIOR (pelo
            ritmo do acorde, como na sessão 6). Ou (tecla T) o acorde do knob SHAPE do Cycles.
            COLOR cor das bananas tocadas · SHAPE abre/inverte o acorde · SWEEP o tranco (afunda,
            esquerda, direita, inclina, torce) e de onde as bananas chegam · CONTOUR rebote · DISTORTION
            bananas tortas · DECAY quanto o acorde fica aceso (e enquanto o trig segura)
   - KICK   O TÍTULO: BANANA GOLD se forma no kick, uma letra por batida; cada kick dá um soco nas letras
            e muda o ângulo da câmera. Com BANANA GOLD inteiro e o BAIXO tocando, a palavra troca de
            COMPASSO EM COMPASSO, na cabeça do compasso: BANANA GOLD → TRAUMA RJ → os nomes do LINEUP →
            de novo; o baixo saiu, volta BANANA GOLD. COLOR o jeito da letra · SHAPE o soco · SWEEP a ordem
            · CONTOUR rebote · DISTORTION letras fatiadas · DECAY quanto dura
   - SNARE  AS CORES: cada caixa troca o degradê do flyer, rápido. SHAPE a forma (mancha, faixa, persiana,
            ladrilhos 3D, corte) · COLOR qual paleta · SWEEP de onde · CONTOUR borda ondulada ·
            DISTORTION desregistro · DECAY velocidade da troca
   - PERC   TRAUMA RJ: uma letra por batida, carimbada; pronta, o endereço, a data palavra por palavra e
            o desenho das bananas; depois cada perc faz uma letra pular. COLOR a tinta · SHAPE o pulo ·
            SWEEP a ordem · CONTOUR rebote · DISTORTION letras desalinhadas · DECAY duração do pulo
   - METAL  O SPRAY ANDA: o granulado de spray em volta do cacho cresce e dá um passo a cada hi-hat; o
            granulado do papel; uma poeira de tinta. COLOR (spray, tinta, 2ª tinta, creme, risco) · SHAPE
            tamanho · SWEEP sentido (horário, anti-horário, vai e volta, salto, sorteio) · CONTOUR
            zigue-zague · DISTORTION tremido · DECAY o brilho do passo
   - TONE   03 ANOS: um caractere por nota, e a linha anda como uma onda a cada nota; o brilho quente atrás
            do cacho pulsa. COLOR sentido · SHAPE forma da onda · SWEEP a ordem · CONTOUR maciez ·
            DISTORTION tremor · DECAY quanto dura
   ATO FINAL: a música termina só no acorde e o Cycles para (STOP pelo MIDI; sem MIDI Clock, 2,5 s de
            silêncio total) → o cacho se despedaça: a rachadura sai das bananas do último acorde, cada
            banana se solta (algumas partem ao meio), gira, vira em 3D e cai; o talo cai junto; o resto sai.
            No PLAY de novo, o 1º acorde traz o cacho inteiro.
   Delay/reverb: as mesmas coisas, mais fracas (não montam nada). LFO: posição, giro, escala, cor, etc.

   API: hit · reset · destroy · state · clock · setText/getText/nextText ('musica' | 'knob') ·
        setIntensity (0–2) · setPerspective (0.5–2.5) · setBpm · setMessage/getMessage (o lineup)   */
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
const smooth = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
// as letras do flyer: larga e pesada (BANANA GOLD, 03 ANOS, TRAUMA RJ), condensada (o lineup), texto (rodapé)
const WIDE = '"Archivo Wide", "Arial Black", Impact, sans-serif', COND = '"Archivo Cond", "Arial Narrow", Impact, sans-serif', TXT = '"Archivo Text", Arial, sans-serif';

// as tintas: o degradê do fundo (5 paradas, de cima pra baixo) e as cores das coisas
const PALS = [
  { name: 'flyer', sky: ['#0a0907', '#0d0a08', '#c3301d', '#e4652c', '#d6a443'], title: '#f2eb48', ban: '#ecb843', line: '#16100a', cream: '#f4e6c2', foot: '#1b120a', p2: '#7d1a10', spray: '#f2cf4e' },
  { name: 'noite', sky: ['#06051a', '#0a0926', '#2a2d98', '#6b4bcf', '#e2a04c'], title: '#f2eb48', ban: '#ecb843', line: '#100c1e', cream: '#f4e6c2', foot: '#120d26', p2: '#1d1f6e', spray: '#f2cf4e' },
  { name: 'mato', sky: ['#050a06', '#07110a', '#1b6a3b', '#4c9e48', '#d8cf47'], title: '#f2eb48', ban: '#ecb843', line: '#0f160c', cream: '#f4e6c2', foot: '#10180c', p2: '#0f3d22', spray: '#f2e25a' },
  { name: 'rosa', sky: ['#13060b', '#1b0710', '#c22c62', '#ec6e69', '#f1b25b'], title: '#f2eb48', ban: '#ecb843', line: '#1c0a0f', cream: '#fff0d8', foot: '#24080f', p2: '#6a1131', spray: '#ffd25a' },
  { name: 'ouro', sky: ['#271805', '#362307', '#b77916', '#e2af3c', '#f3dd7c'], title: '#fff3a6', ban: '#f6d257', line: '#1d1306', cream: '#fff6dc', foot: '#2a1b06', p2: '#5a3907', spray: '#fff0a0' },
  { name: 'tinta', sky: ['#f2eb48', '#f2eb48', '#f0c43c', '#e7962f', '#d8662a'], title: '#16100a', ban: '#f6d257', line: '#16100a', cream: '#16100a', foot: '#16100a', p2: '#c3301d', spray: '#16100a' },
];
const SKY_AT = [0, 0.17, 0.5, 0.76, 1];
const PKEYS = ['title', 'ban', 'line', 'cream', 'foot', 'p2', 'spray'];
const LIGHTP = [4, 5], DARKP = [1, 2, 3];
const hex2 = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const mixHex = (a, b, k) => { const A = hex2(a), B = hex2(b); return '#' + A.map((x, i) => Math.round(x + (B[i] - x) * k).toString(16).padStart(2, '0')).join(''); };
const rgba = (h, a) => { const n = hex2(h); return `rgba(${n[0]},${n[1]},${n[2]},${a})`; };

const BRAND = 'BANANA GOLD', VENUE = 'TRAUMA RJ', ADDR = 'RUA DO CARMO, 58 - CENTRO', DATE = ['23', 'DE', 'DEZEMBRO', 'DE', '2026'], ANOS = '03 ANOS';
const NT = BRAND.replace(/ /g, '').length;          // as letras de BANANA GOLD (10)
const NV = VENUE.replace(/ /g, '').length;          // as de TRAUMA RJ (8)
const NA = ANOS.replace(/ /g, '').length;           // os caracteres de 03 ANOS (6)
const NX = 1 + DATE.length + 1;                     // depois de TRAUMA RJ: o endereço, a data (5 palavras), o desenho
const LINEUP = 'MARY OLIVETTI, LYSIA b2b SEED SELECTOR, BENO b2b PEBO, PERPETTUO b2b BERANGER';

// os acordes do Cycles (SHAPE da máquina CHORD, manual, apêndice C), em semitons a partir da nota do trig
const CHORDS = [
  ['uníssono ×2', [0]], ['uníssono ×3', [0]], ['uníssono ×4', [0]], ['menor', [0, 3, 7]], ['maior', [0, 4, 7]], ['sus2', [0, 2, 7]], ['sus4', [0, 5, 7]],
  ['m7', [0, 3, 7, 10]], ['7', [0, 4, 7, 10]], ['m(maj7)', [0, 3, 7, 11]], ['maj7', [0, 4, 7, 11]], ['7sus4', [0, 5, 7, 10]], ['dim7', [0, 3, 6, 9]],
  ['m(add9)', [0, 3, 7, 14]], ['add9', [0, 4, 7, 14]], ['m6', [0, 3, 7, 9]], ['6', [0, 4, 7, 9]], ['m(b5)', [0, 3, 6]], ['(b5)', [0, 4, 6]],
  ['m7(b5)', [0, 3, 6, 10]], ['7(b5)', [0, 4, 6, 10]], ['aum', [0, 4, 8]], ['m7(#5)', [0, 3, 8, 10]], ['7(#5)', [0, 4, 8, 10]], ['m(b6)', [0, 3, 7, 8]],
  ['m9 sem 5ª', [0, 3, 10, 14]], ['9 sem 5ª', [0, 4, 10, 14]], ['add9(b5)', [0, 4, 6, 14]], ['maj7(b5)', [0, 4, 6, 11]], ['7(b9) sem 5ª', [0, 4, 10, 13]],
  ['sus4(#5 b9)', [0, 5, 8, 13]], ['sus4 add#5', [0, 5, 7, 8]], ['add(b5)', [0, 4, 6, 7]], ['6 add4 sem 5ª', [0, 4, 5, 9]], ['maj7/6 sem 5ª', [0, 4, 9, 11]],
  ['maj9 sem 5ª', [0, 4, 11, 14]], ['quartas', [0, 5, 10, 15]], ['quintas', [0, 7, 14, 21]],
];
const NOTE = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
function voicing(notes, v) {
  const n = notes.slice();
  if (v === 1) n.push(n.shift() + 12); else if (v === 2) { n.push(n.shift() + 12); n.push(n.shift() + 12); }
  else if (v === 3) { if (n.length >= 3) n[1] += 12; } else if (v === 4) n.push(n[0] + 12);
  return n.sort((a, b) => a - b);
}

// o cacho: 5 mãos de bananas em volta do talo (apontando pra cima e pra fora) e, depois do nó, um cachinho
// pendurado (pra baixo). Cada banana tem uma nota: o acorde acende as bananas das notas dele.
// [altura, raio, quantas, comprimento] em unidades da altura do cacho
const HANDS = [[0.08, 0.11, 6, 0.21], [0.19, 0.14, 7, 0.24], [0.3, 0.15, 7, 0.25], [0.41, 0.14, 7, 0.24], [0.51, 0.11, 6, 0.21]];
const BAN = [];
HANDS.forEach(([y, r, n, L], h) => { for (let k = 0; k < n; k++) BAN.push({ hand: h, y, r, L, th: ((k + (h % 2) * 0.5) / n) * TAU, up: true, tw: (h % 2 ? 0.45 : -0.45) * (k % 2 ? 1 : 0.7) }); });
for (const d of [-1.05, -0.36, 0.36, 1.05, 2.5]) BAN.push({ hand: 5, y: 0.72, r: 0.05, L: 0.22, th: -Math.PI / 2 + d, up: false, tw: d * 0.25 });
BAN.forEach((b, i) => { b.i = i; b.midi = 48 + i; b.pc = (i * 7) % 12; });
const NBN = BAN.length, NBP = 12;   // bananas e pontos ao longo de cada uma
const BOTTOM = 0.95, TOP = -0.17;    // o cacho vai de TOP a BOTTOM (talo em cima, cachinho embaixo)

// uma parte que se monta: n unidades visíveis, quando cada uma entrou e quando saiu
function units(max) { return { n: 0, max, inT: new Float32Array(max).fill(-9), outT: new Float32Array(max).fill(-9) }; }
const add = (U, t) => { if (U.n >= U.max) return false; U.inT[U.n] = t; U.n++; return true; };
const remove = (U, t) => { if (U.n <= 0) return false; U.n--; U.outT[U.n] = t; return true; };
const shown = (U, i, t, dur = 0.08) => smooth(i < U.n ? (t - U.inT[i]) / dur : 1 - (t - U.outT[i]) / 0.12);
const isOut = (U, i) => i >= U.n;
function orderOf(n, sw) {
  const a = Array.from({ length: n }, (_, i) => i), c = (n - 1) / 2;
  if (sw === 1) a.reverse(); else if (sw === 2) a.sort((x, y) => Math.abs(x - c) - Math.abs(y - c) || x - y); else if (sw === 3) a.sort((x, y) => Math.abs(y - c) - Math.abs(x - c) || x - y);
  else if (sw === 4) for (let i = n - 1; i > 0; i--) { const j = (R() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
const punch = (dtv, life, el = 0) => (dtv < 0 || dtv > life ? 0 : Math.exp(-dtv / life * 4) * (el > 0.05 ? Math.cos(dtv / life * Math.PI * (1 + el * 4)) : 1));

export function createBananaGold(canvas, opts = {}) {
  // ---------- texturas (feitas uma vez) ----------
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const grain = mk(180, 180);
  { const g = grain.getContext('2d'); for (let i = 0; i < 2600; i++) { g.fillStyle = R() < 0.65 ? 'rgba(20,16,10,0.18)' : 'rgba(255,240,200,0.13)'; const s = R() < 0.85 ? 1 : 2; g.fillRect((R() * 180) | 0, (R() * 180) | 0, s, s); } }
  const pats = new Map();
  function fillPat(kind, col, ctx) {
    const key = kind + col; if (pats.has(key)) return pats.get(key);
    if (pats.size > 48) pats.clear();
    const n = kind === 'stip' ? 5 : 8, c = mk(n, n), g = c.getContext('2d'); g.fillStyle = col;
    if (kind === 'stripe') g.fillRect(0, 0, 8, 4);
    else if (kind === 'stip') { g.beginPath(); g.arc(1.5, 1.5, 0.95, 0, TAU); g.fill(); g.beginPath(); g.arc(4, 4, 0.7, 0, TAU); g.fill(); }
    else { g.beginPath(); g.arc(4, 4, 2.4, 0, TAU); g.fill(); }
    const p = ctx.createPattern(c, 'repeat'); pats.set(key, p); return p;
  }
  // o spray em volta do cacho: pontos fixos (ângulo, raio, tamanho), mais densos perto das bananas
  // (NSP = quanto spray cabe; SPA/SPR = pontos fixos de onde sai a poeira de tinta)
  const NSP = 900, SPA = new Float32Array(NSP), SPR = new Float32Array(NSP);
  for (let i = 0; i < NSP; i++) { SPA[i] = R() * TAU; SPR[i] = 0.6 + 0.9 * Math.pow(R(), 1.7); }
  let fontsOK = false;
  if (document.fonts && document.fonts.load) Promise.all(['"Archivo Wide"', '"Archivo Cond"', '"Archivo Text"'].map((f) => document.fonts.load('80px ' + f))).then(() => { fontsOK = true; metrics.clear(); }).catch(() => {});

  // ---------- estado ----------
  let harm = 'musica', lineup = opts.message || LINEUP, names = [];
  let intensity = 1, persp = 1, bpm = null, counts;
  // título (kick)
  let tStyle, dType, shocks, nameI, prevI, swT, nSw, nSeed, camI, camYawT, camPitchT;
  // o cacho (chord)
  let bOn, bIn, bOut, press, pressEnd, pressV, chordName, chordNotes, chordPC, hlCol, banFrom, bend, pressLife, lastChordT, kbHitT, kbHitV, kbDir, kbEl, ST;
  // cores (snare)
  let pal, curPal, palFrom, palMixT, palDur, palShown, tr, misreg, misregT;
  // TRAUMA RJ e o rodapé (perc)
  let FO, FX, rankV, hopT, hopI, hopShape, hopDur, hopEl, venCol, venSk;
  // 03 ANOS e o brilho (tone)
  let AN, rankA, waveA, waveAT, waveShape, waveDir, wavePh, wavePhT, waveTrem, waveK, anSoft, glow, glowT;
  // o spray (metal)
  let SG, haloN, mq, mqShow, mqDir, mqKind, mqSize, mqT, mqDec, mqEl, mqJit, mqSeed, grainL;
  let TT, last, leaveT;
  let camYaw = 0, camPitch = 0, kbTurn = 0, kbTurnT = 0;
  const E3 = { x: 0.45, y: 0.55 };
  const CAM = [[0.25, 0.15], [-0.3, 0.25], [0.35, -0.2], [-0.2, -0.15]];
  const PT = Array.from({ length: 140 }, () => ({ on: false }));

  function parseLineup() { names = lineup.split(',').map((s) => s.trim().toUpperCase()).filter(Boolean); if (!names.length) names = LINEUP.split(',').map((s) => s.trim().toUpperCase()); }
  function reset() {
    counts = { kicks: 0, basses: 0, hats: 0, snares: 0, percs: 0, chords: 0, echoes: 0, names: 0, notes: 0, colors: 0 };
    parseLineup();
    tStyle = 0; dType = 0; shocks = []; nameI = 0; prevI = -2; swT = -9; nSw = 0; nSeed = 0; camI = 0; camYawT = CAM[0][0]; camPitchT = CAM[0][1];
    bOn = new Uint8Array(NBN); bIn = new Float32Array(NBN).fill(-9); bOut = new Float32Array(NBN).fill(-9);
    press = new Float32Array(NBN).fill(-9); pressEnd = new Float32Array(NBN).fill(-9); pressV = 1; ST = units(1);
    chordName = ''; chordNotes = []; chordPC = new Uint8Array(12); hlCol = 0; banFrom = 0; bend = new Float32Array(NBN); pressLife = 0.45; lastChordT = -99; kbHitT = -9; kbHitV = 0; kbDir = 0; kbEl = 0;
    CH_ON.length = 0; lastBb = false; downT = -99;
    pal = 0; curPal = PALS[0]; palFrom = PALS[0]; palMixT = -9; palDur = 0.15; palShown = 0; tr = null; misreg = 0; misregT = 0;
    FO = units(NV); FX = units(NX); rankV = orderOf(NV, 0); hopT = new Float32Array(NV).fill(-9); hopI = -1; hopShape = 0; hopDur = 0.25; hopEl = 0; venCol = 0; venSk = 0;
    AN = units(NA); rankA = orderOf(NA, 0); waveA = 1; waveAT = 1; waveShape = 0; waveDir = 1; wavePh = 0; wavePhT = 0; waveTrem = 0; waveK = 1; anSoft = 0; glow = 0; glowT = 0;
    SG = units(1); haloN = 0; mq = 0; mqShow = 0; mqDir = 1; mqKind = 0; mqSize = 1; mqT = -9; mqDec = 0.15; mqEl = 0; mqJit = 0; mqSeed = 0; grainL = 0; kbTurn = 0; kbTurnT = 0;
    TT = units(NT);
    last = { kick: -99, bass: -99, chord: -99, snare: -99, hat: -99, perc: -99 }; leaveT = { kick: 0, bass: 0, chord: 0, snare: 0, hat: 0, perc: 0 };
    for (const p of PT) p.on = false;
    crash = null; crashPending = false; rec = null;
  }

  // ---------- tempo da música ----------
  const beatLen = () => 60 / (bpm || (FM() && FM().bpm()) || 120);
  // ATO FINAL: o STOP do Cycles (pelo MIDI) com o cacho na tela → o cacho se despedaça e cai
  function clock(m) { if (m && m.kind === 'transport' && m.state === 'stop') shatterNow(); }
  let crash = null, crashPending = false, rec = null;
  const bunchOnScreen = () => { for (let i = 0; i < NBN; i++) if (bOn[i]) return true; return false; };
  function shatterNow() { if (!crash && bunchOnScreen()) crashPending = true; }
  let fDur = 0.08, fWob = 0, fSk = 0;
  const TITLES = () => 2 + names.length;   // 0 = BANANA GOLD, 1 = TRAUMA RJ, 2… = o lineup
  const nameOf = (i) => (i <= 0 ? BRAND : i === 1 ? VENUE : names[(i - 2) % names.length]);
  const bassIn = (t) => t - last.bass < clamp(16 * beatLen(), 6, 12);
  function barDue(c, t) {
    const bar = 4 * beatLen(), since = t - swT, st = Number.isFinite(c.step) ? c.step % 16 : -1;
    if (since < bar - beatLen() * 0.5) return false;
    if (st >= 0) return st === 0 || since > 2 * bar;
    if (t - downT < 8 * bar) { const ph = ((t - downT) / bar) % 1; return ph < 0.1 || ph > 0.9 || since > 2 * bar; }
    return true;
  }
  function stepInBar() {
    const fm = FM(); if (!fm || !fm.transportState) return -1;
    const T = fm.transportState(); if (!T.synced || !T.running || !T.live) return -1;
    const st = Math.round(T.ticks / 6 + (now() - T.lastT) / (beatLen() / 4));
    return ((st % 16) + 16) % 16;
  }

  // ---------- o acorde (a mesma harmonia da sessão 6) ----------
  function chordOf(c) {
    const semis = Number.isFinite(c.rawPitch) ? clamp(Math.round(c.rawPitch) - 64, -24, 24) : Math.round((c.pitch || 0) * 24);
    const note = (Number.isFinite(c.note) ? c.note : 60) + semis;
    if (harm === 'knob') {
      const shRaw = Number.isFinite(c.rawShape) ? c.rawShape : Math.round(clamp(c.shape, 0, 1) * 127), ci = clamp(Math.floor(shRaw * CHORDS.length / 128), 0, CHORDS.length - 1);
      return { name: NOTE[((note % 12) + 12) % 12] + ' ' + CHORDS[ci][0], notes: CHORDS[ci][1].map((s) => note + s) };
    }
    // trigs 1, 4 e 8 = Dó menor; trig 14 = Si♭ maior (o que vem depois do intervalo de 6 passos)
    const bb = isBb(c, Number.isFinite(c.at) ? c.at : now());
    return { name: bb ? 'B♭ maior' : 'C menor', notes: voicing(bb ? [58, 62, 65] : [60, 63, 67], st5(c.shape)) };
  }
  const CH_ON = [];
  let lastBb = false, downT = -99;
  function isBb(c, t) {
    const sl = beatLen() / 4, prev = CH_ON.length ? CH_ON[CH_ON.length - 1] : -99;
    if (t - prev < Math.max(0.06, sl * 0.6)) return lastBb;
    if (t - prev > 4 * 4 * beatLen()) CH_ON.length = 0;
    CH_ON.push(t); if (CH_ON.length > 6) CH_ON.shift();
    const n = CH_ON.length;
    if (n >= 4) {
      const g = CH_ON[n - 1] - CH_ON[n - 2], before = Math.max(CH_ON[n - 2] - CH_ON[n - 3], CH_ON[n - 3] - CH_ON[n - 4], n >= 5 ? CH_ON[n - 4] - CH_ON[n - 5] : 0);
      const wasBb = lastBb; lastBb = g >= before * 1.4;
      if (wasBb && !lastBb) downT = t;
    } else {
      const st = Number.isFinite(c.step) ? c.step % 16 : stepInBar();
      lastBb = st === 13;
    }
    return lastBb;
  }

  // ---------- instrumentos ----------
  function kick(v, c) {
    const t = now(); counts.kicks++; last.kick = t;
    tStyle = st5(c.color); dType = st5(c.shape);
    fDur = ANC(c.decay, [0.04, 0.06, 0.09, 0.15, 0.25]); fWob = c.contour; fSk = c.dist;
    // BANANA GOLD se forma no kick: uma letra por batida (na ordem do SWEEP)
    if (TT.n < NT) { if (TT.n === 0) { nameI = 0; prevI = -2; nSw = st5(c.sweep); nSeed = (R() * 97) | 0; } add(TT, t); if (TT.n === NT) swT = t; }
    // inteiro e com o baixo tocando: a palavra troca de compasso em compasso, na cabeça do compasso
    else if (bassIn(t) && barDue(c, t)) { prevI = nameI; nameI = (nameI + 1) % TITLES(); swT = t; nSw = st5(c.sweep); nSeed = (R() * 97) | 0; counts.names++; }
    shocks.push({ t0: t, v: (0.6 + 0.4 * v) * intensity, dir: st5(c.sweep), el: c.contour, life: ANC(c.decay, [0.08, 0.14, 0.22, 0.36, 0.6]), frag: c.dist }); if (shocks.length > 4) shocks.shift();
    camI = (camI + 1) % CAM.length; camYawT = CAM[camI][0]; camPitchT = CAM[camI][1];
  }
  function chord(v, c) {
    const t = now(); counts.chords++; last.chord = t; lastChordT = t;
    const ch = chordOf(c); chordName = ch.name; chordNotes = ch.notes;
    chordPC.fill(0); for (const m of chordNotes) chordPC[((m % 12) + 12) % 12] = 1;
    hlCol = st5(c.color); banFrom = st5(c.sweep); pressLife = ANC(c.decay, [0.12, 0.25, 0.45, 0.9, 1.8]); kbDir = st5(c.sweep); kbEl = c.contour;
    // o cacho aparece inteiro no primeiro acorde (o talo e as bananas, rapidinho, uma atrás da outra)
    if (bOn.indexOf(0) >= 0) { for (let i = 0; i < NBN; i++) if (!bOn[i]) { bOn[i] = 1; bIn[i] = t + i * 0.005; } if (!ST.n) add(ST, t); }
    for (let i = 0; i < NBN; i++) bend[i] = c.dist > 0.02 ? (R() - 0.5) * c.dist : 0;
    // o ataque: as bananas das notas do acorde acendem na hora (as de antes apagam na hora)
    for (let i = 0; i < NBN; i++) if (pressEnd[i] > t) pressEnd[i] = t;
    for (const b of BAN) if (chordPC[b.pc]) { press[b.i] = t; pressEnd[b.i] = t + pressLife; }
    pressV = 0.6 + 0.4 * v; kbHitT = t; kbHitV = (0.6 + 0.4 * v) * intensity; counts.notes += chordNotes.length;
    kbTurnT = (counts.chords % 2 ? 1 : -1) * 0.3 * persp;   // o cacho vira um pouco a cada acorde
  }
  function startTrans(to, t, shape, from, soft2, dur, dist = 0) {
    tr = { t0: t, dur, shape, from: curPal.sky.slice(), to: PALS[to].sky, p2: PALS[to].p2, org: from, soft: soft2, dist, seed: R() * 1000, cx: 0.2 + R() * 0.6, cy: 0.2 + R() * 0.6 };
    pal = to; palDur = dur; counts.colors++;
  }
  function snare(v, c) {
    const t = now(); counts.snares++; last.snare = t;
    const org = st5(c.color);
    let to = pal;
    if (org === 0) to = (pal + 1) % PALS.length; else if (org === 1) to = LIGHTP.find((i) => i !== pal) ?? 4; else if (org === 2) to = DARKP.filter((i) => i !== pal)[(R() * 2) | 0]; else if (org === 3) to = pal === 5 ? 0 : 5; else to = (pal + 1 + ((R() * (PALS.length - 1)) | 0)) % PALS.length;
    startTrans(to, t, st5(c.shape), st5(c.sweep), c.contour, ANC(c.decay, [0.04, 0.08, 0.15, 0.3, 0.6]), c.dist);
    misreg = Math.max(misreg, (1.5 + c.dist * 12) * persp * (0.6 + 0.4 * v)); misregT = R() * TAU;
  }
  function perc(v, c) {
    const t = now(); counts.percs++; last.perc = t;
    venCol = st5(c.color); hopShape = st5(c.shape); hopEl = c.contour; venSk = c.dist; hopDur = ANC(c.decay, [0.08, 0.15, 0.25, 0.4, 0.7]);
    if (FO.n === 0) rankV = orderOf(NV, st5(c.sweep));
    if (FO.n < NV) { const i = rankV[FO.n]; add(FO, t); hopT[i] = t; return; }       // TRAUMA RJ, uma letra por batida, carimbada
    if (FX.n < NX) { add(FX, t); return; }                                            // pronto: o endereço, a data, o desenho
    hopI = (hopI + 1) % NV; hopT[rankV[hopI]] = t;                                    // depois: uma letra pula
  }
  function hat(v, c) {
    const t = now(); counts.hats++; last.hat = t;
    if (SG.n === 0) add(SG, t);
    haloN = Math.min(NSP, haloN + 110); grainL = Math.min(1, grainL + 0.06);
    mqKind = st5(c.color); mqSize = 0.85 + c.shape * 0.45; mqEl = c.contour; mqJit = c.dist; mqDec = ANC(c.decay, [0.04, 0.08, 0.15, 0.3, 0.6]);
    const sw = st5(c.sweep);   // o spray anda um passo: horário, anti-horário, vai e volta, salto, sorteio
    if (sw === 0) mq += 1; else if (sw === 1) mq -= 1; else if (sw === 2) { if (counts.hats % 8 === 0) mqDir = -mqDir; mq += mqDir; } else if (sw === 3) mq += 3; else mq += 1 + ((R() * 5) | 0);
    mqT = t; mqSeed = R() * 1000;
    dust(v, c, t);
  }
  function dust(v, c, t) {
    const n = Math.round((1 + 5 * v) * (0.5 + 0.5 * intensity)), kind = st5(c.color), mode5 = st5(c.sweep), life = ANC(c.decay, [0.3, 0.6, 1, 1.6, 2.6]);
    for (let i = 0; i < n; i++) {
      const p = PT.find((q) => !q.on); if (!p) break;
      sprayPos((R() * Math.max(1, haloN)) | 0, mqShow * TAU / 48);
      p.on = true; p.born = t; p.life = life * (0.7 + R() * 0.6); p.kind = kind; p.mode = mode5; p.x = SPQ[0]; p.y = SPQ[1];
      const a = R() * TAU, sp = (30 + R() * 70) * (1 + c.dist * 1.5);
      p.vx = Math.cos(a) * sp; p.vy = Math.sin(a) * sp; if (mode5 === 1) { p.vx *= 0.3; p.vy = -Math.abs(p.vy) - 18; } else if (mode5 === 2) { p.vx = (R() < 0.5 ? -1 : 1) * (60 + R() * 80); p.vy *= 0.2; } else if (mode5 === 3) { p.ox = p.x; p.oy = p.y; p.ang = a; p.rad = 3; }
      p.s = (1.8 + R() * 2.8) * (1 + c.shape * 1.4); p.vib = c.contour; p.c = (kind + ((R() * 2) | 0)) % 4; p.rot = R() * TAU; p.ph = R() * TAU;
    }
  }
  function bass(v, c) {
    const t = now(); counts.basses++; last.bass = t;
    if (AN.n === 0) rankA = orderOf(NA, st5(c.sweep));
    add(AN, t);                                                                  // 03 ANOS: um caractere por nota
    anSoft = c.contour;
    waveAT = Math.min(2.6, waveAT + (0.4 + 0.6 * v) * intensity); waveShape = st5(c.shape); waveDir = c.color > 0.5 ? -1 : 1;
    waveK = ANC(c.decay, [6, 3.5, 2, 1.2, 0.6]); waveTrem = Math.max(waveTrem, c.dist);
    wavePhT += 0.9 * waveDir;                                                    // a linha anda um passo
    glowT = Math.min(1.5, glowT + (0.35 + 0.5 * v) * intensity);                // e o brilho atrás do cacho pulsa
  }
  function echo(type, v, c) {
    counts.echoes++; const t = now();
    if (type === 'kick') { if (TT.n) { shocks.push({ t0: t, v: v * 0.35 * intensity, dir: st5(c.sweep), el: c.contour, life: 0.12, frag: 0 }); if (shocks.length > 4) shocks.shift(); } }
    else if (type === 'bass') { waveAT = Math.min(2.6, waveAT + 0.15 * v); glowT = Math.min(1.5, glowT + 0.1 * v); }
    else if (type === 'snare') misreg = Math.max(misreg, 3 * persp);
    else if (type === 'chord') { kbHitT = t; kbHitV = 0.3 * v; }
    else if (type === 'hat') grainL = Math.min(1, grainL + 0.02);
    else if (type === 'perc' && FO.n === NV) { hopI = (hopI + 1) % NV; hopT[rankV[hopI]] = t; }
  }
  function hit(type, amount = 1, ctx) {
    const v = clamp(Number.isFinite(+amount) ? +amount : 1, 0, 1), c = ctx || { ...PR(type), v };
    if (c.replica) return echo(type, v, c);
    if (type === 'kick') kick(v, c); else if (type === 'bass') bass(v, c); else if (type === 'hat') hat(v, c);
    else if (type === 'snare') snare(v, c); else if (type === 'perc') perc(v, c); else if (type === 'chord') chord(v, c);
  }
  // som calado uns 4 compassos: a parte dele vai embora
  function leaving(t) {
    const idle = clamp(16 * beatLen(), 6, 12), step = 0.25 * beatLen();
    const go = (role, fn) => { if (t - last[role] > idle && t - leaveT[role] > step) { leaveT[role] = t; fn(); } };
    if (nameI > 0 && (!bassIn(t) || t - last.kick > idle)) { prevI = nameI; nameI = 0; swT = t; }
    go('kick', () => remove(TT, t));
    go('bass', () => { remove(AN, t); glowT = 0; });
    go('chord', () => { for (let i = 0; i < NBN; i++) if (bOn[i]) { bOn[i] = 0; bOut[i] = t + (NBN - 1 - i) * 0.004; } while (ST.n) remove(ST, t); });
    go('snare', () => { if (pal !== 0 && !tr) startTrans(0, t, 4, 0, 0, 0.3); });
    go('hat', () => { haloN = Math.max(0, haloN - 150); if (!haloN) remove(SG, t); grainL = Math.max(0, grainL - 0.08); });
    go('perc', () => { if (!remove(FX, t)) remove(FO, t); });
  }

  // ---------- desenho ----------
  // L0: o título (tx, ty, tw, th), o 03 ANOS (a altura e onde), o cacho (centro, topo, altura), o rodapé
  const L0 = { W: 1, H: 1, port: false, m: 0, tx: 0, ty: 0, tw: 1, th: 1, ay: 0, ah: 1, aw: 1, bx: 0, by: 0, bh: 1, fy: 0, fs: 1 };
  const letters = [], OLD = [];
  const metrics = new Map();
  function letterW(ctx, ch, size, font) { const k = ch + '|' + size + '|' + font; let w = metrics.get(k); if (w == null) { ctx.font = `${size}px ${font}`; w = ctx.measureText(ch).width; metrics.set(k, w); } return w; }
  function layout(W, H) {
    const port = H > W * 1.05, m = Math.min(W, H) * 0.04;
    Object.assign(L0, { W, H, port, m });
    if (!port) {
      // deitado: BANANA GOLD em cima, o cacho no meio, "03" à esquerda e "ANOS" à direita dele, rodapé embaixo
      L0.tx = m; L0.ty = m * 0.7; L0.tw = W - 2 * m; L0.th = H * 0.15;
      L0.ah = H * 0.2; L0.ay = H * 0.6; L0.aw = W * 0.3;
      L0.by = H * 0.205; L0.bh = (H * 0.885 - L0.by) / (BOTTOM - TOP); L0.bx = W / 2;
      L0.fs = H * 0.04; L0.fy = H - m * 0.8;
    } else {
      // em pé (como o flyer): BANANA GOLD, 03 ANOS embaixo, o cacho, o rodapé
      L0.tx = m; L0.ty = m; L0.tw = W - 2 * m; L0.th = W * 0.13;
      L0.ah = W * 0.17; L0.ay = L0.ty + L0.th + W * 0.03 + L0.ah; L0.aw = W - 2 * m;
      L0.by = L0.ay + W * 0.04; L0.fs = W * 0.042; L0.fy = H - m;
      L0.bh = Math.min((H - L0.fs * 3.2 - m - L0.by) / (BOTTOM - TOP), W * 0.95); L0.bx = W / 2;
    }
  }
  // as letras de um nome do lineup ("B2B" e "(RJ)" pequenos); no celular, nome comprido quebra em duas linhas
  function nameLetters(ctx, name, out, font) {
    out.length = 0;
    const chars = [];
    for (const part of name.split(/(\([^)]*\)|\bB2B\b)/i)) { if (!part) continue; const small = /^\(|^b2b$/i.test(part); for (const ch of part) chars.push({ ch, small }); }
    while (chars.length && chars[chars.length - 1].ch === ' ') chars.pop();
    let lines = [chars];
    if (L0.port && chars.length > 12) { let best = -1, bd = 1e9; chars.forEach((c, i) => { if (c.ch === ' ' && Math.abs(i - chars.length / 2) < bd) { bd = Math.abs(i - chars.length / 2); best = i; } }); if (best > 0) lines = [chars.slice(0, best), chars.slice(best + 1)]; }
    const SM = 0.42, lh = L0.th / lines.length;
    let size = lh / 0.74;
    for (const ln of lines) { let w = 0; for (const c of ln) w += letterW(ctx, c.ch, 100, font) * (c.small ? SM : 1); size = Math.min(size, L0.tw / (w / 100)); }
    size = Math.floor(size);
    lines.forEach((ln, li) => {
      let w = 0; ln.forEach((c) => { w += letterW(ctx, c.ch, Math.max(6, Math.round(size * (c.small ? SM : 1))), font); });
      let x = L0.tx + (L0.tw - w) / 2;
      const base = L0.ty + lh * (li + 1) - lh * 0.04;
      ln.forEach((c) => { const sz = Math.max(6, Math.round(size * (c.small ? SM : 1))), cw = letterW(ctx, c.ch, sz, font); if (c.ch !== ' ') out.push({ ch: c.ch, x: x + cw / 2, y: base - (c.small ? size * 0.05 : 0), w: cw, h: sz * 0.74, size: sz, font }); x += cw; });
    });
    return out;
  }
  function shockAt(i, n, t, s) {
    const u = n > 1 ? i / (n - 1) : 0.5, d = s.dir === 0 ? Math.abs(u - 0.5) * 2 : s.dir === 1 ? u : s.dir === 2 ? 1 - u : s.dir === 3 ? (i % 2) * 0.5 : Math.sin(u * Math.PI);
    return s.v * punch(t - s.t0 - d * 0.04, s.life, s.el);
  }
  // uma letra com volume 3D (o lado que vira encolhe e o volume aparece do outro lado)
  function drawGlyph(ctx, L, a, style, fragAmt, R3, ink, ink2) {
    ctx.save();
    ctx.translate(L.x, L.y);
    let sx = 1, sy = 1, sk = 0, dy = 0;
    if (dType === 0) { sx = sy = 1 + a * 0.18; } else if (dType === 1) { sy = 1 + a * 0.32; sx = 1 - a * 0.08; } else if (dType === 2) { sk = a * 0.28; } else if (dType === 3) { dy = -a * L.h * 0.16; } else { sy = 1 + a * 0.3; }
    if (dType === 4) { ctx.translate(0, -L.h); ctx.scale(1, sy); ctx.translate(0, L.h); } else ctx.translate(0, dy);
    ctx.transform(sx, 0, -sk - (L.skew || 0), dType === 4 ? 1 : sy, 0, 0);
    if (L.rot) ctx.rotate(L.rot);
    let ox = 0, oy = 0, nL = 0;
    if (R3) {
      const cy = Math.abs(Math.cos(R3.yaw)), cp = Math.abs(Math.cos(R3.pitch));
      ctx.translate(0, -L.h * 0.5); ctx.scale(Math.max(0.04, cy), Math.max(0.04, cp)); ctx.translate(0, L.h * 0.5);
      if (R3.dep > 0.6) { ox = (E3.x + Math.sin(R3.yaw) * 1.1) * R3.dep / Math.max(0.25, cy); oy = (E3.y + Math.sin(R3.pitch) * 1.1) * R3.dep / Math.max(0.25, cp); nL = clamp(Math.round(Math.hypot(ox * cy, oy * cp) / 1.6), 2, 10); }
    }
    ctx.font = `${L.size}px ${L.font}`; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    if (nL) {
      if (style === 1) { ctx.lineWidth = Math.max(1.5, L.size * 0.02); ctx.strokeStyle = ink2; for (let k = nL; k >= 1; k -= 2) ctx.strokeText(L.ch, ox * k / nL, oy * k / nL); }
      else { ctx.fillStyle = ink2; for (let k = nL; k >= 1; k--) ctx.fillText(L.ch, ox * k / nL, oy * k / nL); }
    }
    const paint = (dx, dy2) => {
      if (style === 1) { ctx.lineWidth = Math.max(2, L.size * 0.035); ctx.strokeStyle = ink; ctx.strokeText(L.ch, dx, dy2); return; }
      ctx.fillStyle = style === 3 ? fillPat('stripe', ink, ctx) : style === 4 ? fillPat('dot', ink, ctx) : ink;
      ctx.fillText(L.ch, dx, dy2);
    };
    if (style === 2) { ctx.fillStyle = ink2; ctx.fillText(L.ch, L.size * 0.035 * persp, L.size * 0.03 * persp); }
    if (fragAmt > 0.02) {
      for (let s = 0; s < 3; s++) { ctx.save(); ctx.beginPath(); ctx.rect(-L.w, -L.h * (1 - s / 3) - 2, L.w * 2, L.h / 3 + 2); ctx.clip(); paint((s - 1) * fragAmt * L.w * 0.25, 0); ctx.restore(); }
    } else paint(0, 0);
    ctx.restore();
  }
  function rankOf(i, n) {
    const cc = (n - 1) / 2;
    if (nSw === 1) return n - 1 - i;
    if (nSw === 2 || nSw === 3) { const idx = Array.from({ length: n }, (_, j) => j).sort((x, y) => (nSw === 2 ? 1 : -1) * (Math.abs(x - cc) - Math.abs(y - cc)) || x - y); return idx.indexOf(i); }
    if (nSw === 4) { const idx = Array.from({ length: n }, (_, j) => j).sort((x, y) => ((x * 7 + nSeed) % n) - ((y * 7 + nSeed) % n)); return idx.indexOf(i); }
    return i;
  }
  const titleFont = (i) => (i <= 1 ? WIDE : COND);   // BANANA GOLD e TRAUMA RJ na larga; o lineup na condensada (como no flyer)
  const titleInk = (P, i) => (i <= 1 ? P.title : P.cream);
  // o título: BANANA GOLD (no kick, letra por letra) ou o nome da vez (o de antes vira e some)
  function drawTitle(ctx, P, t, vis) {
    let any = false; for (let i = 0; i < NT; i++) if (shown(TT, i, t, fDur) > 0) { any = true; break; }
    if (!any) return;
    const dep3 = L0.th * 0.07 * persp, sw = t - swT, brand = nameI === 0;
    nameLetters(ctx, nameOf(nameI), letters, titleFont(nameI));
    const n = letters.length, stg = Math.min(0.02, 0.14 / Math.max(1, n));
    const oldOn = prevI > -2 && sw < 0.12;
    if (oldOn) nameLetters(ctx, nameOf(prevI), OLD, titleFont(prevI));
    const skew = (vis.geom || 0) * 0.3, mr = misreg;
    for (let pass = mr > 0.5 ? 0 : 1; pass < 2; pass++) {
      if (pass === 0) { ctx.save(); ctx.translate(Math.cos(misregT) * mr, Math.sin(misregT) * mr); }
      if (oldOn) for (let j = 0; j < OLD.length; j++) {
        const o = clamp((sw - j * stg * 0.5) / 0.05, 0, 1); if (o >= 1) continue;
        const L = OLD[j]; L.skew = skew; L.rot = 0;
        drawGlyph(ctx, L, 0, pass ? tStyle : 0, 0, { yaw: o * 1.55 * (j % 2 ? 1 : -1), pitch: 0, dep: pass ? dep3 : 0 }, pass ? titleInk(P, prevI) : P.p2, P.p2);
      }
      for (let i = 0; i < n; i++) {
        const cc = (n - 1) / 2, r = nSw === 0 ? i : nSw === 1 ? n - 1 - i : nSw === 2 ? Math.abs(i - cc) * 2 : nSw === 3 ? (cc - Math.abs(i - cc)) * 2 : (i * 7 + nSeed) % n;
        const kf = brand ? shown(TT, rankOf(i, n), t, fDur) : 1, ks = prevI > -2 ? clamp((sw - 0.04 - r * stg) / 0.06, 0, 1) : 1, k = Math.min(kf, ks); if (k <= 0) continue;
        let a = 0, fr = 0; for (const s of shocks) { const v = shockAt(i, n, t, s); a += v; fr = Math.max(fr, s.frag * Math.abs(v)); }
        const L = letters[i]; L.skew = skew; L.rot = 0;
        const ent = brand && !isOut(TT, rankOf(i, n)) ? 1 - kf : 0;
        if (ent > 0) { a += ent * 0.9; fr = Math.max(fr, fSk * ent); if (fWob > 0.05) L.rot = fWob * 0.35 * Math.sin(ent * Math.PI * 3) * ent; }
        drawGlyph(ctx, L, a, pass ? tStyle : 0, pass ? fr : 0, { yaw: (1 - k) * 1.5 * (i % 2 ? 1 : -1), pitch: clamp(a * 0.35, 0, 0.8), dep: pass ? dep3 : 0 }, pass ? titleInk(P, nameI) : P.p2, P.p2);
      }
      if (pass === 0) ctx.restore();
    }
  }
  const wf = (x) => { const s = waveShape; if (s === 0) return Math.sin(x); if (s === 1) return (2 / Math.PI) * Math.asin(Math.sin(x)); if (s === 2) return Math.tanh(Math.sin(x) * 2.2); if (s === 3) return Math.sin(x) * 0.75 + Math.sin(x * 2) * 0.25; return Math.sin(x) * 0.6 + Math.sin(x * 2.3 + 1) * 0.4; };
  // 03 ANOS (baixo): um caractere por nota, carimbado girando; a linha anda como onda a cada nota
  const AG = [];
  function anosGlyphs(ctx) {
    AG.length = 0;
    const SP = letterW(ctx, ' ', 100, WIDE);
    let w03 = 0, wAN = 0; for (const ch of '03') w03 += letterW(ctx, ch, 100, WIDE); for (const ch of 'ANOS') wAN += letterW(ctx, ch, 100, WIDE);
    let size;
    if (!L0.port) {   // deitado: "03" à esquerda do cacho, "ANOS" à direita, do mesmo tamanho
      size = Math.floor(Math.min(L0.ah / 0.74, L0.aw / (Math.max(w03, wAN) / 100)));
      let x = L0.m + (L0.aw - w03 * size / 100) / 2; for (const ch of '03') { const cw = letterW(ctx, ch, size, WIDE); AG.push({ ch, x: x + cw / 2, y: L0.ay, w: cw, h: size * 0.74, size, font: WIDE }); x += cw; }
      x = L0.W - L0.m - L0.aw + (L0.aw - wAN * size / 100) / 2; for (const ch of 'ANOS') { const cw = letterW(ctx, ch, size, WIDE); AG.push({ ch, x: x + cw / 2, y: L0.ay, w: cw, h: size * 0.74, size, font: WIDE }); x += cw; }
    } else {          // em pé: 03 ANOS numa linha, largura toda
      size = Math.floor(Math.min(L0.ah / 0.74, L0.aw / ((w03 + SP + wAN) / 100)));
      let x = L0.m + (L0.aw - (w03 + SP + wAN) * size / 100) / 2;
      for (const ch of ANOS) { const cw = letterW(ctx, ch, size, WIDE); if (ch !== ' ') AG.push({ ch, x: x + cw / 2, y: L0.ay, w: cw, h: size * 0.74, size, font: WIDE }); x += cw; }
    }
    return AG;
  }
  function drawAnos(ctx, P, t) {
    let any = false; for (let i = 0; i < NA; i++) if (shown(AN, i, t, 0.2) > 0) { any = true; break; }
    if (!any) return;
    anosGlyphs(ctx);
    const A = waveA, trm = waveTrem > 0.02 ? waveTrem : 0, dep = AG[0].size * 0.06 * persp;
    for (let i = 0; i < NA; i++) {
      const r = rankA.indexOf(i), k = shown(AN, r, t, 0.12 + anSoft * 0.25); if (k <= 0) continue;
      const L = AG[i], out = isOut(AN, r);
      const wy = wf(i * 0.8 - wavePh) * L.h * 0.09 * (A - 0.6) * 1.4 + (trm ? Math.sin(t * 9 + i * 1.7) * trm * L.h * 0.04 : 0);
      const spin = out ? (1 - k) * 1.2 : (1 - k) * Math.PI * 1.2;   // carimbado: chega girando como moeda e assenta
      const stamp = out ? 1 : 1 + 0.25 * (1 - smooth((t - AN.inT[r]) / 0.08));
      const G = { ...L, y: L.y + wy, size: L.size, rot: 0, skew: 0 };
      ctx.save(); ctx.globalAlpha *= out ? k : 1; ctx.translate(G.x, G.y - G.h / 2); ctx.scale(stamp, stamp); ctx.translate(-G.x, -(G.y - G.h / 2));
      drawGlyph(ctx, G, 0, 0, 0, { yaw: spin * (i % 2 ? 1 : -1), pitch: wf(i * 0.8 - wavePh + 0.5) * 0.12 * (A - 0.6), dep }, P.title, P.p2);
      ctx.restore();
    }
  }
  // o brilho quente atrás do cacho (o baixo pulsa)
  function drawGlow(ctx, P, t) {
    const g = glow; if (g < 0.02) return;
    const cx = L0.bx, cy = L0.by + L0.bh * 0.35, r = L0.bh * 0.75;
    const gr = ctx.createRadialGradient(cx, cy, r * 0.05, cx, cy, r);
    gr.addColorStop(0, rgba(P.spray, Math.min(0.55, 0.32 * g))); gr.addColorStop(0.55, rgba(P.spray, Math.min(0.25, 0.12 * g))); gr.addColorStop(1, rgba(P.spray, 0));
    ctx.fillStyle = gr; ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  }
  // ---------- o cacho em 3D ----------
  const BX = new Float32Array(NBP), BY = new Float32Array(NBP), BZ = new Float32Array(NBP), WW = new Float32Array(NBP);
  const LX = new Float32Array(NBP), LY = new Float32Array(NBP), RX = new Float32Array(NBP), RY = new Float32Array(NBP);
  const ORD = BAN.map((b) => b.i), ZB = new Float32Array(NBN);
  const BT = { cx: 0, cy: 0, s: 1, syw: 0, cyw: 1, spt: 0, cpt: 1, F: 3.2 };
  // ponto do cacho (x, y pra baixo, z) em unidades da altura → tela
  function proj(x, y, z, o, ax, ay) {
    const yc = y - 0.42, X = x * BT.cyw - z * BT.syw, Z0 = x * BT.syw + z * BT.cyw, Y = yc * BT.cpt - Z0 * BT.spt, Z = yc * BT.spt + Z0 * BT.cpt, sc = BT.F / (BT.F + Z);
    ax[o] = BT.cx + X * sc * BT.s; ay[o] = BT.cy + Y * sc * BT.s; return Z;
  }
  const bShown = (i, t) => (bOn[i] ? smooth((t - bIn[i]) / 0.08) : 1 - smooth((t - bOut[i]) / 0.12));
  const downOf = (p0, p1, t) => (t < p0 ? 0 : t < p1 ? 1 : 1 - smooth((t - p1) / 0.05));
  // a linha do meio da banana (e a largura) → BX, BY, WW; devolve a profundidade média
  function bananaLine(b, t, e, pop, vis) {
    let zs = 0;
    const out = 1 - e, mag = vis.magnet || 0, bd = bend[b.i];
    let dx = 0, dy = 0, dz = 0, gs = 1;
    if (!bOn[b.i]) gs = e; else if (banFrom === 0) dy = -0.35 * out; else if (banFrom === 1) dx = -0.6 * out; else if (banFrom === 2) dx = 0.6 * out; else if (banFrom === 3) gs = e; else dz = 1.2 * out;   // de onde as bananas chegam
    const wav = mag > 0.2 ? Math.sin(t * 2 - b.i * 0.5) * mag * 0.03 : 0;
    for (let j = 0; j < NBP; j++) {
      const s = j / (NBP - 1), L = b.L * gs * (1 + 0.12 * pop);
      let rad, hy;
      // pra fora do talo e a ponta curva pra cima (como no flyer); as de baixo, abertas em leque pra baixo
      if (b.up) { const r0 = b.r * 0.3; rad = r0 + (b.r + L * 0.5 * (1 + 0.15 * pop) - r0) * (1 - (1 - s) * (1 - s)); hy = b.y - L * (0.04 * s + 0.56 * s * s); }
      else { rad = b.r + L * 0.62 * s; hy = b.y + L * (0.62 * s + 0.3 * s * s); }
      const th = b.th + bd * s * 0.9 + wav * s + b.tw * s * s;   // a banana também curva de lado
      const z = proj(Math.cos(th) * rad + dx, hy + dy, Math.sin(th) * rad + dz, j, BX, BY);
      zs += z; WW[j] = L * 0.27 * Math.pow(Math.sin(Math.PI * (0.05 + 0.9 * s)), 0.6) * (0.4 + 0.6 * Math.min(1, s * 2.6 + 0.25));
    }
    return zs / NBP;
  }
  // a fita da banana (contorno) a partir da linha do meio
  function ribbon(scale) {
    for (let j = 0; j < NBP; j++) {
      const a = Math.max(0, j - 1), c = Math.min(NBP - 1, j + 1), dx = BX[c] - BX[a], dy = BY[c] - BY[a], l = Math.hypot(dx, dy) || 1, hw = WW[j] * scale;
      LX[j] = BX[j] - dy / l * hw; LY[j] = BY[j] + dx / l * hw; RX[j] = BX[j] + dy / l * hw; RY[j] = BY[j] - dx / l * hw;
    }
  }
  function ribbonPath(g) { g.beginPath(); g.moveTo(LX[0], LY[0]); for (let j = 1; j < NBP; j++) g.lineTo(LX[j], LY[j]); for (let j = NBP - 1; j >= 0; j--) g.lineTo(RX[j], RY[j]); g.closePath(); }
  function drawBunch(ctx, P, t, vis) {
    let any = false; for (let i = 0; i < NBN; i++) if (bShown(i, t) > 0) { any = true; break; }
    if (!any) return;
    // o tranco do ataque (SWEEP): afunda, esquerda, direita, inclina, torce; o cacho vira um pouco a cada acorde e com a câmera
    const jk = kbHitV * punch(t - kbHitT, 0.22, kbEl);
    let yaw = kbTurn + camYaw * 0.8 + (vis.rot || 0) * 0.5, pit = 0.1 + camPitch * 0.3, sx = 0, sy = 0;
    if (kbDir === 0) sy = jk * 0.035; else if (kbDir === 1) sx = -jk * 0.05; else if (kbDir === 2) sx = jk * 0.05; else if (kbDir === 3) pit += jk * 0.3; else yaw += jk * 0.45;
    BT.s = L0.bh * (1 + (vis.scale || 0) * 0.05); BT.cx = L0.bx + sx * L0.bh; BT.cy = L0.by + (0.42 - TOP) * L0.bh + sy * L0.bh;
    BT.syw = Math.sin(yaw); BT.cyw = Math.cos(yaw); BT.spt = Math.sin(pit); BT.cpt = Math.cos(pit); BT.F = 3.2 / Math.min(1.8, persp);
    const lw = Math.max(1.2, L0.bh * 0.0105), hl = [PALS[pal].title === PALS[pal].line ? P.p2 : P.title, P.cream, P.p2, '#8fc23f', P.line][hlCol], flashC = mixHex(hl, '#ffffff', 0.45);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.strokeStyle = P.line;
    // o talo (atrás de tudo): sai do alto, curva, desce pelo meio do cacho até o nó; o nó amarrado; o cabinho
    const st = shown(ST, 0, t, 0.1);
    if (st > 0) {
      ctx.globalAlpha = st;
      for (let j = 0; j < NBP; j++) { const s = j / (NBP - 1), y = TOP + (0.74 - TOP) * s, x = s < 0.22 ? -0.1 * Math.pow(1 - s / 0.22, 2) : 0; proj(x, y + (s < 0.1 ? 0.03 * (1 - s / 0.1) : 0), 0, j, BX, BY); WW[j] = 0.042 * (s < 0.12 ? 0.75 : 1); }
      ribbon(BT.s); ribbonPath(ctx); ctx.fillStyle = mixHex(P.ban, P.line, 0.12); ctx.fill(); ctx.lineWidth = lw; ctx.stroke();
      if (rec) rec.push({ pts: polyPts(), col: mixHex(P.ban, P.line, 0.12), line: P.line, stalk: true });
      ctx.fillStyle = fillPat('stip', P.line, ctx); ctx.globalAlpha = st * 0.55; ctx.fill(); ctx.globalAlpha = st;
      // o nó (3 voltas tortas) entre o cacho de cima e o cachinho
      for (let k = 0; k < 3; k++) {
        const y0 = 0.6 + k * 0.035; proj(-0.045, y0, -0.02, 0, BX, BY); proj(0.045, y0 + 0.03, -0.02, 1, BX, BY); proj(0.045, y0 + 0.055, -0.02, 2, BX, BY); proj(-0.045, y0 + 0.025, -0.02, 3, BX, BY);
        ctx.beginPath(); ctx.moveTo(BX[0], BY[0]); ctx.lineTo(BX[1], BY[1]); ctx.lineTo(BX[2], BY[2]); ctx.lineTo(BX[3], BY[3]); ctx.closePath(); ctx.fillStyle = P.ban; ctx.fill(); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    // as bananas: de trás pra frente
    for (const b of BAN) { const e = bShown(b.i, t); ZB[b.i] = e > 0 ? bananaLine(b, t, e, 0, vis) : -99; }
    ORD.sort((a, c) => ZB[c] - ZB[a]);
    for (const i of ORD) {
      const e = bShown(i, t); if (e <= 0) continue;
      const b = BAN[i], dn = downOf(press[i], pressEnd[i], t) * pressV, lit = dn > 0.3;
      const z = bananaLine(b, t, e, dn, vis), far = clamp((z + 0.25) / 0.5, 0, 1);
      ribbon(BT.s * BT.F / (BT.F + z));
      const col = lit ? (t - press[i] < 0.09 ? flashC : hl) : mixHex(P.ban, P.line, far * 0.2);
      ctx.globalAlpha = bOn[i] ? Math.min(1, e * 1.5) : e;
      ribbonPath(ctx); ctx.fillStyle = col; ctx.fill();
      // a sombra pontilhada do flyer: meia fita do lado de baixo
      ctx.save(); ctx.clip();
      ctx.beginPath(); const low = (RY[NBP >> 1] > LY[NBP >> 1]) ? 1 : 0;
      for (let j = 0; j < NBP; j++) { const x = low ? RX[j] : LX[j], y = low ? RY[j] : LY[j]; if (j) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
      for (let j = NBP - 1; j >= 0; j--) ctx.lineTo(BX[j] + ((low ? RX[j] : LX[j]) - BX[j]) * 0.45, BY[j] + ((low ? RY[j] : LY[j]) - BY[j]) * 0.45);
      ctx.closePath(); ctx.fillStyle = fillPat('stip', P.line, ctx); ctx.globalAlpha *= lit ? 0.3 : 0.6; ctx.fill();
      ctx.restore();
      ribbonPath(ctx); ctx.lineWidth = lw; ctx.stroke();
      // a pontinha escura e o cabinho
      ctx.fillStyle = P.line; ctx.beginPath(); ctx.arc(BX[NBP - 1], BY[NBP - 1], Math.max(1, WW[NBP - 1] * BT.s * 0.55 + lw * 0.5), 0, TAU); ctx.fill();
      if (rec) rec.push({ pts: polyPts(), col, line: P.line, lit });
    }
    ctx.globalAlpha = 1;
  }
  const polyPts = () => { const p = []; for (let j = 0; j < NBP; j++) p.push([LX[j], LY[j]]); for (let j = NBP - 1; j >= 0; j--) p.push([RX[j], RY[j]]); return p; };
  // o ato final: cada banana se solta (algumas partem ao meio), gira, vira em 3D e cai; o talo cai em 3 pedaços
  function buildCrash(t) {
    const pieces = [], sc = L0.H / 720, span = L0.bh;
    const cen = (pts) => { let x = 0, y = 0; for (const q of pts) { x += q[0]; y += q[1]; } return [x / pts.length, y / pts.length]; };
    let cx = 0, cy = 0, cn = 0; for (const k of rec) if (k.lit) { const c = cen(k.pts); cx += c[0]; cy += c[1]; cn++; }
    if (cn) { cx /= cn; cy /= cn; } else { cx = L0.bx; cy = L0.by + L0.bh * 0.45; }
    const piece = (poly, k, extra) => {
      const c = cen(poly), dx = c[0] - cx, dy = c[1] - cy, d = Math.hypot(dx, dy) || 1, sp = (120 + R() * 240) * sc;
      pieces.push({ pts: poly.map((q) => [q[0] - c[0], q[1] - c[1]]), c, vx: dx / d * sp + (R() - 0.5) * 60 * sc, vy: dy / d * sp * 0.35 - (220 + R() * 360) * sc,
        w: (R() - 0.5) * 9, fs: (R() - 0.5) * 12, delay: 0.04 + d / span * 0.55, col: k.col, side: mixHex(k.col, k.line, 0.45), line: k.line, broke: false, ...extra });
    };
    for (const k of rec) {
      const n = k.pts.length / 2;
      if (k.stalk) { for (let j = 0; j < 3; j++) { const a = Math.round(j * (n - 1) / 3), b = Math.round((j + 1) * (n - 1) / 3); piece([...k.pts.slice(a, b + 1), ...k.pts.slice(2 * n - 1 - b, 2 * n - a)], k, { delay2: 0.15 }); } continue; }
      if (R() < 0.45) { const m = n >> 1; piece([...k.pts.slice(0, m + 1), ...k.pts.slice(2 * n - 1 - m)], k); piece([...k.pts.slice(m, n), ...k.pts.slice(n, 2 * n - m)], k); }
      else piece(k.pts, k);
    }
    crash = { t0: t, pieces, g: 2300 * sc, clearAt: t + 0.45, cleared: false };
    for (let i = 0; i < NBN; i++) { bOn[i] = 0; bOut[i] = t - 1; }   // o cacho inteiro vira os pedaços (some na hora)
    while (ST.n) remove(ST, t - 1);
    for (const p of PT) p.on = false;
  }
  function drawCrash(ctx, t) {
    let alive = 0;
    if (!crash.cleared && t >= crash.clearAt) {   // o resto sai junto: o fim fica limpo (só o fundo)
      crash.cleared = true;
      while (TT.n) remove(TT, t); while (FO.n) remove(FO, t); while (FX.n) remove(FX, t); while (AN.n) remove(AN, t); while (SG.n) remove(SG, t);
      haloN = 0; glowT = 0; grainL = 0; shocks = []; if (nameI > 0) { prevI = -2; nameI = 0; }
    }
    ctx.lineJoin = 'round';
    for (const p of crash.pieces) {
      const tau = t - crash.t0 - p.delay;
      let x = p.c[0], y = p.c[1], rot = 0, fl = 1;
      if (tau < 0) { const sh = (1 + tau / p.delay) * 1.6; x += Math.sin(t * 70 + p.c[1]) * sh; y += Math.cos(t * 63 + p.c[0]) * sh; }
      else {
        if (!p.broke) { p.broke = true; burst(p.c[0], p.c[1], t); }
        x += p.vx * tau; y += p.vy * tau + 0.5 * crash.g * tau * tau; rot = p.w * tau; fl = Math.cos(p.fs * tau);
      }
      if (y > L0.H + 300) continue;
      alive++;
      ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(Math.max(0.06, Math.abs(fl)), 1);
      ctx.beginPath(); p.pts.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.closePath();
      ctx.fillStyle = fl < 0 ? p.side : p.col; ctx.fill(); ctx.lineWidth = Math.max(1.2, L0.bh * 0.0105); ctx.strokeStyle = p.line; ctx.stroke();
      if (tau >= 0 && tau < 0.07) { ctx.globalAlpha = 1 - tau / 0.07; ctx.fillStyle = '#fffbe8'; ctx.fill(); }
      ctx.restore();
    }
    if (!alive) crash = null;
  }
  function burst(x, y, t) {
    for (let i = 0; i < 2; i++) {
      const p = PT.find((q) => !q.on); if (!p) return;
      const a = R() * TAU, sp = 60 + R() * 140;
      p.on = true; p.born = t; p.life = 0.5 + R() * 0.5; p.kind = 0; p.mode = 0; p.x = x; p.y = y; p.vx = Math.cos(a) * sp; p.vy = Math.sin(a) * sp - 60; p.s = 2 + R() * 3; p.vib = 0; p.c = (R() * 4) | 0; p.rot = 0; p.ph = 0;
    }
  }
  // ---------- o spray em volta do cacho (hi-hat) ----------
  const SPQ = new Float32Array(2);
  const HX = 0.5, HY = 0.6, HC = 0.42;   // o halo do spray: meia largura e meia altura (× altura do cacho) e o centro
  function sprayPos(i, ang) {   // → SPQ (sem criar nada por ponto)
    const cx = L0.bx, cy = L0.by + L0.bh * HC, rx = L0.bh * HX * 0.75, ry = L0.bh * HY * 0.75;
    const a = SPA[i] + ang, zz = mqEl > 0.05 ? (i % 2 ? 1 : -1) * mqEl * 0.08 : 0, r = SPR[i] + zz;
    SPQ[0] = cx + Math.cos(a) * r * rx; SPQ[1] = cy + Math.sin(a) * r * ry;
  }
  // o spray é uma textura de pontinhos (feita uma vez por tamanho e por tinta, em baixa resolução):
  // névoa + milhares de grãos, mais densos perto do cacho; o hi-hat faz ela crescer, piscar e girar um passo
  const sprayTex = new Map(); let sprayH = 0;
  function sprayCanvas(col) {
    const hh = Math.round(L0.bh * HY * 2);
    if (hh !== sprayH) { sprayTex.clear(); sprayH = hh; }
    let c = sprayTex.get(col); if (c) return c;
    if (sprayTex.size > 5) sprayTex.clear();
    const k = Math.min(1, 640 / Math.max(1, hh)), h = Math.max(8, Math.round(hh * k)), w = Math.max(8, Math.round(h * HX / HY));
    c = mk(w, h); const g = c.getContext('2d');
    g.save(); g.translate(w / 2, h / 2); g.scale(w / h, 1);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, h / 2); gr.addColorStop(0, rgba(col, 0.42)); gr.addColorStop(0.5, rgba(col, 0.2)); gr.addColorStop(1, rgba(col, 0));
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, h / 2, 0, TAU); g.fill(); g.restore();
    g.fillStyle = col;
    const n = Math.round(w * h * 0.12);
    for (let i = 0; i < n; i++) {
      const a = R() * TAU, r = 0.22 + 0.78 * Math.pow(R(), 1.5), sz = R() < 0.88 ? 1 : 2;
      g.globalAlpha = 0.35 + 0.65 * R() * (1.15 - r);
      g.fillRect(Math.round(w / 2 + Math.cos(a) * r * w / 2), Math.round(h / 2 + Math.sin(a) * r * h / 2), sz, sz);
    }
    sprayTex.set(col, c); return c;
  }
  function drawSpray(ctx, P, t) {
    const sp = shown(SG, 0, t, 0.06); if (sp <= 0 || haloN <= 0) return;
    const fl = punch(t - mqT, mqDec, 0), amt = Math.min(1, haloN / NSP), T = PALS[pal];
    const tex = sprayCanvas([T.spray, T.line, T.p2, T.cream, T.title][mqKind]);
    const ang = mqShow * TAU / 48, zz = mqEl > 0.05 ? (Math.round(mqShow) % 2 ? 1 : -1) * mqEl * 0.07 : 0;
    const jx = mqJit > 0.05 ? Math.sin(mqSeed) * mqJit * L0.bh * 0.025 : 0, jy = mqJit > 0.05 ? Math.cos(mqSeed * 1.3) * mqJit * L0.bh * 0.025 : 0;
    const sc = (0.6 + 0.4 * amt) * mqSize * (1 + 0.05 * fl);
    ctx.save(); ctx.globalAlpha = sp * Math.min(1, (0.3 + 0.7 * amt) * (0.8 + 0.35 * fl + 0.15 * Math.min(1, glow)));
    ctx.translate(L0.bx + jx, L0.by + L0.bh * HC + jy); ctx.rotate(ang); ctx.scale(sc * (1 + zz), sc * (1 - zz));
    ctx.drawImage(tex, -L0.bh * HX, -L0.bh * HY, L0.bh * HX * 2, L0.bh * HY * 2);
    ctx.restore();
  }
  // ---------- o rodapé (perc): TRAUMA RJ carimbado; depois o endereço, a data e o desenho ----------
  function drawFooter(ctx, P, t) {
    const fs = L0.fs, m = L0.m, yb = L0.fy, ink = P.foot;
    // TRAUMA RJ: alinhado à direita, na letra larga
    let w100 = 0; for (const ch of VENUE) w100 += letterW(ctx, ch, 100, TXT);
    const vs = Math.floor(Math.min(fs * 1.2, (L0.port ? L0.W * 0.5 : L0.W * 0.3) / (w100 / 100))), vy = yb - fs * 0.95;
    let x = L0.W - m - w100 * vs / 100, gi = 0;
    const face = [ink, P.p2, P.title, P.cream, null][venCol];
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.lineJoin = 'round';
    for (const ch of VENUE) {
      const cw = letterW(ctx, ch, vs, TXT), cx = x + cw / 2; x += cw;
      if (ch === ' ') continue;
      const i = gi++, r = rankV.indexOf(i), e = shown(FO, r, t, 0.05); if (e <= 0) continue;
      const hp = (t - hopT[i]) / hopDur, on = hp >= 0 && hp < 1, pk = on ? Math.sin(Math.PI * Math.min(1, hp * 1.6)) * (1 - hp) * 1.6 * (1 + hopEl * Math.cos(hp * Math.PI * 4) * 0.5) : 0;
      let dy = 0, sx2 = 1, sy2 = 1, rot = 0, yawX = 0;
      if (hopShape === 0) dy = -pk * vs * 0.45; else if (hopShape === 1) { sy2 = 1 - 0.35 * pk; sx2 = 1 + 0.25 * pk; } else if (hopShape === 2) yawX = on ? TAU * smooth(hp) : 0; else if (hopShape === 3) rot = pk * 0.4 * (i % 2 ? 1 : -1); else dy = pk * vs * 0.3;
      const stamp = isOut(FO, r) ? 1 : 1 + 0.35 * (1 - smooth((t - FO.inT[r]) / 0.06));
      const cyw = Math.max(0.06, Math.abs(Math.cos(yawX))), dep = vs * 0.07 * persp, ox = (E3.x + Math.sin(yawX) * 1.1) * dep / Math.max(0.25, cyw), oy = E3.y * dep, nL = clamp(Math.round(Math.hypot(ox * cyw, oy) / 1.6), 2, 7);
      ctx.save(); ctx.globalAlpha = e; ctx.translate(cx, vy + dy); ctx.rotate(rot + (venSk > 0.05 ? (i % 2 ? 1 : -1) * venSk * 0.18 : 0)); ctx.scale(cyw * sx2 * stamp, sy2 * stamp);
      ctx.font = `${vs}px ${TXT}`;
      ctx.fillStyle = P.p2; for (let k = nL; k >= 1; k--) ctx.fillText(ch, ox * k / nL, oy * k / nL);
      if (face) { ctx.fillStyle = face; ctx.fillText(ch, 0, 0); } else { ctx.lineWidth = vs * 0.04; ctx.strokeStyle = ink; ctx.strokeText(ch, 0, 0); }
      ctx.restore();
    }
    // o endereço embaixo de TRAUMA RJ
    const ea = shown(FX, 0, t, 0.08);
    if (ea > 0) { ctx.save(); ctx.globalAlpha = ea; ctx.font = `${Math.round(fs * 0.62)}px ${TXT}`; ctx.textAlign = 'right'; ctx.fillStyle = ink; ctx.fillText(ADDR, L0.W - m, yb - fs * 0.05 + (1 - ea) * fs * 0.4); ctx.restore(); }
    // a data, palavra por palavra (23 DE DEZEMBRO / DE 2026), à esquerda
    ctx.save(); ctx.font = `${Math.round(fs)}px ${TXT}`; ctx.textAlign = 'left'; ctx.fillStyle = ink;
    const lines = [[0, 1, 2], [3, 4]];
    lines.forEach((ln, li) => {
      let xx = m; const y = yb - fs * (lines.length - 1 - li) * 0.98 - fs * 0.05;
      for (const wi of ln) {
        const e = shown(FX, 1 + wi, t, 0.06), word = DATE[wi], ww = ctx.measureText(word + ' ').width;
        if (e > 0) { ctx.save(); ctx.globalAlpha = e; ctx.translate(xx, y); const k = isOut(FX, 1 + wi) ? 1 : 1 + 0.3 * (1 - e); ctx.scale(k, k); ctx.fillText(word, 0, 0); ctx.restore(); }
        xx += ww;
      }
    });
    ctx.restore();
    // o desenho das bananas no meio do rodapé
    const ic = shown(FX, NX - 1, t, 0.1);
    if (ic > 0) {
      // três bananas em meia-lua, em leque (o desenho do rodapé do flyer)
      const s = fs * 1.5, cx = L0.W / 2, cy = yb - fs * 0.7;
      ctx.save(); ctx.globalAlpha = ic; ctx.translate(cx, cy); ctx.scale(ic, ic); ctx.rotate(-0.55); ctx.strokeStyle = ink; ctx.lineWidth = Math.max(1, s * 0.06); ctx.lineJoin = 'round';
      for (let k = 0; k < 3; k++) {
        ctx.save(); ctx.translate(0, (k - 1) * s * 0.17); ctx.rotate((k - 1) * 0.18);
        ctx.beginPath(); ctx.ellipse(0, 0, s * 0.5, s * 0.3, 0, 0.12, Math.PI - 0.12); ctx.ellipse(0, -s * 0.07, s * 0.46, s * 0.17, 0, Math.PI - 0.2, 0.2, true); ctx.closePath(); ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    }
  }
  function drawDust(ctx, P, t, dt, vis) {
    const grav = 30 * (1 + (vis.gravity || 0)), cols = [P.line, P.title, P.cream, P.spray];
    for (const p of PT) {
      if (!p.on) continue;
      const a = (t - p.born) / p.life; if (a > 1) { p.on = false; continue; }
      if (p.mode === 3) { p.ang += dt * 3; p.rad += dt * 40; p.x = p.ox + Math.cos(p.ang) * p.rad; p.y = p.oy + Math.sin(p.ang) * p.rad; }
      else { p.vy += (p.mode === 1 ? -6 : grav * 0.3) * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= Math.exp(-dt * 2.5); p.vy *= Math.exp(-dt * 2); }
      const s = p.s * (p.mode === 4 ? 1 + a * 2 : 1), jx = p.vib > 0.05 ? Math.sin(t * 12 + p.rot * 9) * p.vib * 1.5 : 0;
      ctx.globalAlpha = 1 - a; ctx.fillStyle = cols[p.c]; ctx.strokeStyle = cols[p.c];
      const x = p.x + jx, y = p.y;
      if (p.kind === 0) { ctx.beginPath(); ctx.arc(x, y, s * 0.6, 0, TAU); ctx.fill(); }
      else if (p.kind === 1) ctx.fillRect(x - s / 2, y - s / 2, s, s);
      else if (p.kind === 2) { ctx.beginPath(); ctx.moveTo(x, y - s * 0.7); ctx.lineTo(x + s * 0.6, y + s * 0.5); ctx.lineTo(x - s * 0.6, y + s * 0.5); ctx.closePath(); ctx.fill(); }
      else if (p.kind === 3) { ctx.lineWidth = Math.max(1, s * 0.25); ctx.beginPath(); ctx.moveTo(x - Math.cos(p.rot) * s * 1.5, y - Math.sin(p.rot) * s * 1.5); ctx.lineTo(x + Math.cos(p.rot) * s * 1.5, y + Math.sin(p.rot) * s * 1.5); ctx.stroke(); }
      else { ctx.fillRect(x - s * 0.15, y - s * 0.7, s * 0.3, s * 1.4); ctx.fillRect(x - s * 0.7, y - s * 0.15, s * 1.4, s * 0.3); }
    }
    ctx.globalAlpha = 1;
  }
  // a tinta de agora: as cores das coisas trocam no tempo da troca (rápido)
  function paletteNow(t, pi) {
    if (pi !== palShown) { palFrom = { ...curPal, sky: curPal.sky.slice() }; palMixT = t; palShown = pi; }
    const k = clamp((t - palMixT) / palDur, 0, 1), T = PALS[pi];
    if (k >= 1) { curPal = T; return T; }
    const o = { name: T.name, sky: T.sky.map((c, i) => mixHex(palFrom.sky[i], c, k)) }; for (const key of PKEYS) o[key] = mixHex(palFrom[key], T[key], k); curPal = o; return o;
  }
  function skyOf(ctx, H, sky) { const g = ctx.createLinearGradient(0, 0, 0, H); for (let i = 0; i < SKY_AT.length; i++) g.addColorStop(SKY_AT[i], sky[i]); return g; }
  // o fundo: o degradê novo entra por cima do velho, na forma que o SHAPE da caixa mandou
  function drawBackground(ctx, W, H, t, P) {
    if (!tr) { ctx.fillStyle = skyOf(ctx, H, P.sky); ctx.fillRect(0, 0, W, H); return; }
    const k = clamp((t - tr.t0) / tr.dur, 0, 1);
    if (k >= 1) { tr = null; ctx.fillStyle = skyOf(ctx, H, P.sky); ctx.fillRect(0, 0, W, H); return; }
    ctx.fillStyle = skyOf(ctx, H, tr.from); ctx.fillRect(0, 0, W, H);
    const e = 1 - Math.pow(1 - k, 3), wv = tr.soft, o = tr.org, sd = tr.seed;
    if (tr.dist > 0.05 && tr.shape < 3) {
      const mm = tr.dist * Math.min(W, H) * 0.035 * persp * (1 - e * 0.5);
      ctx.save(); ctx.translate(Math.cos(sd) * mm, Math.sin(sd) * mm); ctx.globalAlpha = 0.85; shapeFill(ctx, W, H, tr.p2, Math.min(1, e * 1.08), wv, o, sd, tr.p2); ctx.restore();
    }
    shapeFill(ctx, W, H, skyOf(ctx, H, tr.to), e, wv, o, sd, tr.to[2]);
  }
  function shapeFill(ctx, W, H, col, e, wv, o, sd, flat) {
    ctx.fillStyle = col;
    if (tr.shape === 0) {
      const pts = [[0.5, 0.5], [0, 0.5], [1, 0.5], [0.5, 0], [tr.cx, tr.cy]][o], cx = pts[0] * W, cy = pts[1] * H, rmax = Math.hypot(Math.max(cx, W - cx), Math.max(cy, H - cy)) * 1.15, r = rmax * e;
      ctx.beginPath();
      for (let i = 0; i <= 48; i++) { const a = i / 48 * TAU, rr = r * (1 + (0.03 + 0.16 * wv) * Math.sin(a * 5 + sd) + 0.05 * wv * Math.sin(a * 11 + sd * 2)); ctx.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); }
      ctx.closePath(); ctx.fill();
    } else if (tr.shape === 1) {
      const horiz = o === 0 || o === 1 || o === 4, Lx = horiz ? W : H, Ly = horiz ? H : W, amp = Lx * (0.01 + 0.06 * wv);
      ctx.beginPath();
      const pos = (u) => { const w2 = amp * Math.sin(u * TAU * 2 + sd); if (o === 4) return [Lx / 2 - (Lx / 2 + amp) * e - w2, Lx / 2 + (Lx / 2 + amp) * e + w2]; const f = (Lx + 2 * amp) * e - amp + w2; return o === 1 || o === 3 ? [Lx - f, Lx] : [0, f]; };
      const N = 24, A2 = [], B2 = [];
      for (let i = 0; i <= N; i++) { const u = i / N, [p0, p1] = pos(u); A2.push([p0, u * Ly]); B2.push([p1, u * Ly]); }
      const P2 = (p) => (horiz ? p : [p[1], p[0]]);
      A2.forEach((p, i) => { const q = P2(p); if (i) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); });
      for (let i = B2.length - 1; i >= 0; i--) { const q = P2(B2[i]); ctx.lineTo(q[0], q[1]); }
      ctx.closePath(); ctx.fill();
    } else if (tr.shape === 2) {
      const n = 9, vert = o !== 1 && o !== 3, Lx = vert ? W : H, Ly = vert ? H : W, bw = Lx / n;
      for (let i = 0; i < n; i++) {
        const ii = o === 2 || o === 3 ? n - 1 - i : i, d = o === 4 ? ((i * 7 + sd) % n) / n : ii / n, q = clamp((e * (1 + 0.6 + wv * 0.6) - d * (0.6 + wv * 0.6)), 0, 1);
        if (q <= 0) continue;
        const w2 = bw * q;
        if (vert) ctx.fillRect(i * bw + (bw - w2) / 2, 0, w2, Ly); else ctx.fillRect(0, i * bw + (bw - w2) / 2, Ly, w2);
      }
    } else if (tr.shape === 3) {   // ladrilhos que viram em 3D; o verso é o degradê novo
      const cols = Math.round(8 - wv * 4), tw = W / cols, rows = Math.max(2, Math.round(H / tw)), th2 = H / rows, shade = mixHex(tr.from[2], '#1c1a15', 0.35), old = skyOf(ctx, H, tr.from);
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
        const u = i / (cols - 1 || 1), v = j / (rows - 1 || 1), d = o === 0 ? u : o === 1 ? 1 - u : o === 2 ? Math.hypot(u - 0.5, v - 0.5) * 1.4 : o === 3 ? v : ((i * 13 + j * 7 + sd) % 17) / 17;
        const q = clamp(e * 1.7 - d * 0.7, 0, 1), c2 = Math.abs(Math.cos(q * Math.PI));
        if (q <= 0) continue;
        const x = i * tw, y = j * th2;
        ctx.fillStyle = shade; ctx.fillRect(x, y, tw + 0.5, th2 + 0.5);
        ctx.fillStyle = q < 0.5 ? old : col; const w2 = tw * Math.max(0.02, c2);
        ctx.fillRect(x + (tw - w2) / 2, y + th2 * 0.06 * (1 - c2), w2 + 0.5, th2 * (1 - 0.12 * (1 - c2)) + 0.5);
      }
    } else if (e > 0.5) ctx.fillRect(0, 0, W, H);
    void flat;
  }

  let grainPat = null;
  const S = createStage(canvas, (dt, t) => {
    const ctx = S.ctx, vis = VIS();
    if (L0.W !== S.W || L0.H !== S.H) { layout(S.W, S.H); metrics.clear(); }
    leaving(t);
    // o acorde fica aceso enquanto o trig segura
    const fm = FM(); if (fm && fm.trackOfRole) { const ti = fm.trackOfRole('chord'), T = ti >= 0 && fm.tracks ? fm.tracks[ti] : null; if (T && T.gateOpen && t - lastChordT < 30) for (let i = 0; i < NBN; i++) if (pressEnd[i] > t - 0.05 && press[i] >= lastChordT) pressEnd[i] = Math.max(pressEnd[i], t + 0.05); }
    waveA += (waveAT - waveA) * ex(14, dt); waveAT += (1 - waveAT) * ex(waveK, dt); wavePh += (wavePhT - wavePh) * ex(16, dt); waveTrem *= Math.exp(-dt * 3);
    glow += (glowT - glow) * ex(18, dt); glowT *= Math.exp(-dt * waveK * 0.5); misreg *= Math.exp(-dt * 9);
    mqShow += (mq - mqShow) * ex(30, dt);
    for (let i = shocks.length - 1; i >= 0; i--) if (t - shocks[i].t0 > shocks[i].life + 0.2) shocks.splice(i, 1);
    camYaw += (camYawT + (vis.rot || 0) * 0.4 - camYaw) * ex(22, dt); camPitch += (camPitchT + (vis.persp || 0) * 0.3 - camPitch) * ex(22, dt);
    E3.x = 0.45 + Math.sin(camYaw) * 0.75; E3.y = 0.55 + Math.sin(camPitch) * 0.5;
    kbTurn += (kbTurnT - kbTurn) * ex(18, dt);
    if (vis.frag > 0.05 && R() < vis.frag * dt * 6 && haloN) dust(0.2 * vis.frag, { ...NEU }, t);
    const pi = vis.hue > 0.2 ? (pal + 1 + Math.round(vis.hue * 2)) % PALS.length : vis.hue < -0.2 ? (pal + 3) % PALS.length : pal, P = paletteNow(t, pi);
    drawBackground(ctx, S.W, S.H, t, P);
    ctx.save();
    if (vis.pos || vis.rot || vis.scale) { ctx.translate(S.W / 2 + vis.pos * S.W * 0.03, S.H / 2); ctx.rotate(vis.rot * 0.05); ctx.scale(1 + vis.scale * 0.08, 1 + vis.scale * 0.08); ctx.translate(-S.W / 2, -S.H / 2); }
    drawGlow(ctx, P, t);
    drawSpray(ctx, P, t);
    if (crashPending) rec = [];
    drawBunch(ctx, P, t, vis);
    if (crashPending) { crashPending = false; buildCrash(t); rec = null; }
    drawAnos(ctx, P, t);
    drawFooter(ctx, P, t);
    drawTitle(ctx, P, t, vis);
    drawDust(ctx, P, t, dt, vis);
    if (crash) drawCrash(ctx, t);
    ctx.restore();
    // sem MIDI Clock (não chega o STOP): silêncio total de 2,5 s com o cacho na tela também é o fim
    if (!crash && !crashPending && bunchOnScreen()) { const T = fm && fm.transportState ? fm.transportState() : null; if (!(T && now() - T.lastT < 2) && Object.values(last).every((x) => t - x > 2.5)) shatterNow(); }
    // o granulado do papel (vem com o hi-hat)
    const ga = grainL * 0.9 + Math.min(0.1, (vis.frag || 0) * 0.3);
    if (ga > 0.01) { ctx.fillStyle = grainPat || (grainPat = ctx.createPattern(grain, 'repeat')); ctx.globalAlpha = Math.min(1, ga); ctx.fillRect(0, 0, S.W, S.H); ctx.globalAlpha = 1; }
  });
  reset();

  const state = () => {
    const parts = PT.reduce((n, p) => n + (p.on ? 1 : 0), 0), bans = bOn.reduce((a, b) => a + b, 0);
    return { ...counts, name: TT.n ? nameOf(nameI) : '', names: names.slice(), harm, palette: PALS[pal].name, style: tStyle, deform: dType, chord: chordName, chordNotes: chordNotes.slice(), step: stepInBar(),
      lit: BAN.filter((b) => chordPC[b.pc] && pressEnd[b.i] > now()).length,
      built: { nome: TT.n, trauma: FO.n, rodape: FX.n, anos: AN.n, bananas: bans, talo: ST.n, spray: haloN, granulado: +grainL.toFixed(2) },
      wave: +waveA.toFixed(2), glow: +glow.toFixed(2), particles: parts, hop: hopShape, transition: tr ? tr.shape : -1, message: lineup, fonts: fontsOK, intensity, persp, crash: !!crash,
      objects: parts + TT.n + FO.n + FX.n + AN.n + bans + ST.n + (haloN ? 1 : 0), quality: +S.quality.toFixed(2) };
  };
  const setHarm = (m) => { harm = String(m).toLowerCase() === 'knob' ? 'knob' : 'musica'; return harm; };
  return {
    hit, reset, canvas, state, clock,
    destroy: () => { S.destroy(); pats.clear(); metrics.clear(); },
    setText: (m) => { setHarm(m); },
    getText: () => harm,
    nextText: () => setHarm(harm === 'musica' ? 'knob' : 'musica'),
    setHoldBars: () => {},
    setIntensity: (x) => { if (Number.isFinite(+x)) intensity = clamp(+x, 0, 2); },
    setSpeed: (x) => { if (Number.isFinite(+x)) intensity = clamp(+x, 0, 2); },
    setPerspective: (x) => { if (Number.isFinite(+x)) persp = clamp(+x, 0.5, 2.5); },
    setBpm: (b) => { if (b > 30 && b < 300) bpm = b; },
    setMessage: (s) => { lineup = String(s == null ? '' : s).slice(0, 160); parseLineup(); },
    getMessage: () => lineup,
  };
}
