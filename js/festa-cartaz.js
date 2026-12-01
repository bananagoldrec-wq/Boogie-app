/* SESSÃO 6 — FESTA LÁ EM CIMA · 5 ANOS · FORTALEZA: o cartaz que se monta com a música.

   Referência: o cartaz dos 5 anos da Festa Lá em Cima (fora da estética Bauhaus das outras sessões):
   risografia — fundo laranja, tinta quase preta, creme, amarelo, verde, azul-violeta, granulado,
   moldura com recortes de ruído.

   COMEÇA SÓ COM O FUNDO. Cada som traz a sua parte; um som calado uns 4 compassos leva a parte dele
   embora, e ela volta quando o som volta. O MOVIMENTO É PRESO AO TEMPO: nada flutua sozinho; cada
   coisa se mexe na batida do seu som, seco, rápido, e para (a câmera 3D muda de ângulo no kick, o
   teclado vira no acorde, a onda anda no baixo, a moldura anda no hi-hat).
   - CHORD  O TECLADO aparece inteiro no primeiro acorde (o amarelo, o creme, a moldura e o papel), e
            cada ataque afunda e acende as teclas do acorde, na hora, com um tranco no teclado.
            Acorde da apresentação (padrão, fixo): trigs 1, 4 e 8 = DÓ MENOR; trig 14 = SI♭ MAIOR — o 14 é
            reconhecido pelo ritmo do acorde (o que vem depois do intervalo de 6 passos); nota, PITCH, SWEEP
            e som não mudam o acorde. Ou (tecla T) o acorde do knob SHAPE do Cycles (os 38
            do manual) + a nota do trig + o PITCH. COLOR cor das teclas tocadas · SHAPE (na música)
            abre/inverte o acorde · SWEEP o tranco (afunda, esquerda, direita, inclina, torce) e de onde
            as teclas chegam · CONTOUR rebote do tranco · DISTORTION teclas tortas · DECAY quanto o
            acorde fica apertado (e enquanto o trig segura)
   - KICK   O TÍTULO: FESTA LÁ EM CIMA se forma no kick, uma letra por batida; cada kick dá um soco
            nas letras e muda o ângulo da câmera. Com FESTA LÁ EM CIMA inteiro e o BAIXO tocando, a
            palavra troca de COMPASSO EM COMPASSO, na cabeça do compasso (o kick do trig 1): FESTA LÁ EM
            CIMA → FORTALEZA → os nomes do LINEUP → de novo; o baixo saiu, volta FESTA LÁ EM CIMA. COLOR o jeito da letra (chapada, contorno, impressão dupla, listrada, pontilhada) ·
            SHAPE o soco (cresce, estica, inclina, onda, escorre) · SWEEP a ordem das letras · CONTOUR
            rebote · DISTORTION letras fatiadas · DECAY quanto dura
   - SNARE  AS CORES: cada caixa troca a tinta do cartaz, rápido. SHAPE a forma (mancha, faixa,
            persiana, ladrilhos que viram em 3D, corte) · COLOR qual paleta · SWEEP de onde a tinta vem
            · CONTOUR borda ondulada · DISTORTION desregistro das placas · DECAY velocidade da troca
   - PERC   FORTALEZA: uma letra por batida, carimbada, boiando na onda; pronta, cada perc faz uma
            letra pular. COLOR a tinta · SHAPE o pulo (sobe, amassa, gira, inclina, afunda) · SWEEP a
            ordem · CONTOUR rebote · DISTORTION letras desalinhadas · DECAY duração do pulo
   - METAL  A MOLDURA ANDA: os recortes de ruído da moldura dão um passo a cada hi-hat; o granulado
            da risografia; uma poeira de tinta. COLOR (recorte de ruído, tinta, 2ª tinta, amarelo,
            listra; e o tipo de poeira) · SHAPE tamanho · SWEEP sentido (horário, anti-horário, vai e
            volta, salto, sorteio) · CONTOUR zigue-zague · DISTORTION tremido · DECAY o brilho do passo
   - TONE   as linhas onduladas em relevo (chão verde, teto azul), uma por nota, e a onda anda um passo
            a cada nota; com 8, o "05 anos" entra letra por letra e anda na órbita. COLOR sentido ·
            SHAPE forma da onda · SWEEP de onde a linha se desenha (e a órbita) · CONTOUR maciez ·
            DISTORTION tremor · DECAY quanto dura
   ATO FINAL: a música termina só no acorde e o Cycles para (STOP pelo MIDI; sem MIDI Clock, 2,5 s de
            silêncio total) → o teclado se despedaça: a rachadura sai das teclas do último acorde e corre
            pelo teclado, cada tecla vira pedaços que saltam, giram, viram em 3D e caem; a moldura cai em
            barras; o resto sai junto. No PLAY de novo, o 1º acorde traz o teclado inteiro.
   Delay/reverb: as mesmas coisas, mais fracas (não montam nada). LFO: posição, giro, escala,
   inclinação, ondas, cor, gravidade, teclas, espaçamento, granulado.

   API: hit · reset · destroy · state · clock · setText/getText/nextText ('musica' | 'knob': qual acorde)
        · setIntensity (0–2) · setPerspective (0.5–2.5: profundidade) · setBpm ·
        setMessage/getMessage (o lineup, nomes separados por vírgula)                             */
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
const hex2 = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const mixHex = (a, b, k) => { const A = hex2(a), B = hex2(b); return '#' + A.map((x, i) => Math.round(x + (B[i] - x) * k).toString(16).padStart(2, '0')).join(''); };
const lum = (h) => { const n = hex2(h); return (n[0] * 0.3 + n[1] * 0.59 + n[2] * 0.11) / 255; };
const dark = (P) => (lum(P.ink) > 0.5 ? P.bg : P.ink);   // contorno sempre escuro
const NG = 11, NB = 14, NL = 2 * Math.max(NG, NB), NY = 20, NC = 15, NK = NY + NC, FORT = 'FORTALEZA', ANOS = '05 anos', NSEG = 10, NT = 13;   // NT: as letras de FESTA LÁ EM CIMA
const LINEUP = 'THALES, MARILIN (MG), BENO (RJ), TOMÉ, VICENTE DE CASTRO';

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
const WHITE_OF = [0, -1, 1, -1, 2, 3, -1, 4, -1, 5, -1, 6], BLACK_OF = [-1, 1, -1, 2, -1, -1, 4, -1, 5, -1, 6, -1];   // semitom → tecla na oitava
// o SHAPE na harmonia da música: fechado, 1ª inversão, 2ª inversão, aberto, com a oitava
function voicing(notes, v) {
  const n = notes.slice();
  if (v === 1) n.push(n.shift() + 12); else if (v === 2) { n.push(n.shift() + 12); n.push(n.shift() + 12); }
  else if (v === 3) { if (n.length >= 3) n[1] += 12; } else if (v === 4) n.push(n[0] + 12);
  return n.sort((a, b) => a - b);
}

// uma parte que se monta: n unidades visíveis, quando cada uma entrou e quando saiu
function units(max) { return { n: 0, max, inT: new Float32Array(max).fill(-9), outT: new Float32Array(max).fill(-9) }; }
const add = (U, t) => { if (U.n >= U.max) return false; U.inT[U.n] = t; U.n++; return true; };
const remove = (U, t) => { if (U.n <= 0) return false; U.n--; U.outT[U.n] = t; return true; };
// quanto da unidade i aparece agora: entra em dur, sai em 0,12 s (seco)
const shown = (U, i, t, dur = 0.08) => smooth(i < U.n ? (t - U.inT[i]) / dur : 1 - (t - U.outT[i]) / 0.12);
const isOut = (U, i) => i >= U.n;
// ordem por SWEEP: da esquerda, da direita, do meio pra fora, das pontas pra dentro, sorteio
function orderOf(n, sw) {
  const a = Array.from({ length: n }, (_, i) => i), c = (n - 1) / 2;
  if (sw === 1) a.reverse(); else if (sw === 2) a.sort((x, y) => Math.abs(x - c) - Math.abs(y - c) || x - y); else if (sw === 3) a.sort((x, y) => Math.abs(y - c) - Math.abs(x - c) || x - y);
  else if (sw === 4) for (let i = n - 1; i > 0; i--) { const j = (R() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
// um soco: sobe na hora e volta (com rebote do CONTOUR), em life segundos
const punch = (dtv, life, el = 0) => (dtv < 0 || dtv > life ? 0 : Math.exp(-dtv / life * 4) * (el > 0.05 ? Math.cos(dtv / life * Math.PI * (1 + el * 4)) : 1));

export function createFestaPoster(canvas, opts = {}) {
  // ---------- texturas (feitas uma vez) ----------
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const grain = mk(180, 180);
  { const g = grain.getContext('2d'); for (let i = 0; i < 2600; i++) { g.fillStyle = R() < 0.65 ? 'rgba(20,16,10,0.16)' : 'rgba(255,248,230,0.13)'; const s = R() < 0.85 ? 1 : 2; g.fillRect((R() * 180) | 0, (R() * 180) | 0, s, s); } }
  const speck = mk(96, 14);
  { const g = speck.getContext('2d'); g.fillStyle = '#f2d7d7'; g.fillRect(0, 0, 96, 14); g.fillStyle = '#1c1a15'; for (let i = 0; i < 640; i++) g.fillRect((R() * 96) | 0, (R() * 14) | 0, R() < 0.7 ? 1 : 2, R() < 0.7 ? 1 : 2); }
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
  let harm = 'musica', lineup = opts.message || LINEUP, names = [];
  let intensity = 1, persp = 1, bpm = null, counts;
  // título = lineup (kick)
  let tStyle, dType, shocks, nameI, prevI, swT, armed, nSw, nSeed, camI, camYawT, camPitchT;
  // teclado (chord)
  let kOn, kIn, kOut, press, pressEnd, pressB, pressBEnd, pressV, chordName, chordNotes, hlCol, keyFrom, keyTiltA, pressLife, lastChordT, kbHitT, kbHitV, kbDir, kbEl;
  // cores (snare)
  let pal, curPal, palFrom, palMixT, palDur, palShown, tr, misreg, misregT;
  // FORTALEZA (perc)
  let FO, fOrdF, rankF, hopT, hopI, hopShape, hopDur, hopEl, fortCol, fortSk;
  // ondas e 05 anos (tone)
  let waveA, waveAT, waveShape, waveDir, wavePh, wavePhT, waveTrem, waveK, lineFrom, lineSoft, orb, orbMode, orbDir, orbAng, orbAngT, orbK, bx, by, bvx, bvy, btrem;
  // moldura que anda (metal)
  let SG, mq, mqDir, mqKind, mqLen, mqT, mqDec, mqEl, mqJit, mqSeed, grainL;
  let TT, LI, FR, BA, last, leaveT;
  // a câmera 3D: muda de ângulo a cada kick (seco); E3 = pra onde vai a profundidade na tela
  let camYaw = 0, camPitch = 0, kbTurn = 0, kbTurnT = 0;
  const E3 = { x: 0.45, y: 0.55 };
  const CAM = [[0.25, 0.15], [-0.3, 0.25], [0.35, -0.2], [-0.2, -0.15]];
  const PT = Array.from({ length: 120 }, () => ({ on: false }));

  function parseLineup() { names = lineup.split(',').map((s) => s.trim().toUpperCase()).filter(Boolean); if (!names.length) names = LINEUP.split(',').map((s) => s.trim()); }
  function reset() {
    counts = { kicks: 0, basses: 0, hats: 0, snares: 0, percs: 0, chords: 0, echoes: 0, names: 0, notes: 0, colors: 0 };
    parseLineup();
    tStyle = 0; dType = 0; shocks = []; nameI = 0; prevI = -2; swT = -9; armed = false; nSw = 0; nSeed = 0; camI = 0; camYawT = CAM[0][0]; camPitchT = CAM[0][1];
    kOn = new Uint8Array(NK); kIn = new Float32Array(NK).fill(-9); kOut = new Float32Array(NK).fill(-9);
    press = new Float32Array(NK).fill(-9); pressEnd = new Float32Array(NK).fill(-9); pressB = new Float32Array(NK).fill(-9); pressBEnd = new Float32Array(NK).fill(-9); pressV = 1;
    chordName = ''; chordNotes = []; hlCol = 0; keyFrom = 0; keyTiltA = new Float32Array(NK); pressLife = 0.45; lastChordT = -99; kbHitT = -9; kbHitV = 0; kbDir = 0; kbEl = 0;
    CH_ON.length = 0; lastBb = false; downT = -99;
    pal = 0; curPal = PALS[0]; palFrom = PALS[0]; palMixT = -9; palDur = 0.15; palShown = 0; tr = null; misreg = 0; misregT = 0;
    FO = units(9); fOrdF = orderOf(9, 0); rankF = new Int8Array(9); for (let r = 0; r < 9; r++) rankF[fOrdF[r]] = r; hopT = new Float32Array(9).fill(-9); hopI = -1; hopShape = 0; hopDur = 0.25; hopEl = 0; fortCol = 0; fortSk = 0;
    waveA = 1; waveAT = 1; waveShape = 0; waveDir = 1; wavePh = 0; wavePhT = 0; waveTrem = 0; waveK = 1; lineFrom = 0; lineSoft = 0; orb = 0; orbMode = 0; orbDir = 1; orbAng = 0; orbAngT = 0; orbK = 6; bx = 0; by = 0; bvx = 0; bvy = 0; btrem = 0;
    SG = units(1); mq = 0; mqDir = 1; mqKind = 0; mqLen = 0.4; mqT = -9; mqDec = 0.15; mqEl = 0; mqJit = 0; mqSeed = 0; grainL = 0; kbTurn = 0; kbTurnT = 0;
    TT = units(NT); LI = units(NL); FR = units(5); BA = units(6);
    last = { kick: -99, bass: -99, chord: -99, snare: -99, hat: -99, perc: -99 }; leaveT = { kick: 0, bass: 0, chord: 0, snare: 0, hat: 0, perc: 0 };
    for (const p of PT) p.on = false;
    crash = null; crashPending = false; rec = null;
  }

  // ---------- tempo da música ----------
  const beatLen = () => 60 / (bpm || (FM() && FM().bpm()) || 120);
  // o play do Cycles (MIDI Clock): FESTA LÁ EM CIMA é a primeira coisa a aparecer
  // ATO FINAL: o STOP do Cycles (pelo MIDI) com o teclado na tela → o teclado se despedaça e cai
  function clock(m) { if (m && m.kind === 'transport' && m.state === 'stop') shatterNow(); }
  let crash = null, crashPending = false, rec = null;
  const keysOnScreen = () => { for (let i = 0; i < NK; i++) if (kOn[i]) return true; return false; };
  function shatterNow() { if (!crash && keysOnScreen()) crashPending = true; }
  let fDur = 0.08, fWob = 0, fSk = 0;   // a chegada de cada letra de FESTA (DECAY, CONTOUR, DISTORTION do kick)
  const TITLES = () => 2 + names.length;   // 0 = FESTA LÁ EM CIMA, 1 = FORTALEZA, 2… = o lineup
  const nameOf = (i) => (i <= 0 ? 'FESTA LÁ EM CIMA' : i === 1 ? 'FORTALEZA' : names[(i - 2) % names.length]);
  const bassIn = (t) => t - last.bass < clamp(16 * beatLen(), 6, 12);
  function barDue(c, t) {
    const bar = 4 * beatLen(), since = t - swT, st = Number.isFinite(c.step) ? c.step % 16 : -1;
    if (since < bar - beatLen() * 0.5) return false;          // ainda não deu um compasso
    if (st >= 0) return st === 0 || since > 2 * bar;           // na cabeça do compasso (ou, se o kick não cair nela, depois de 2)
    if (t - downT < 8 * bar) { const ph = ((t - downT) / bar) % 1; return ph < 0.1 || ph > 0.9 || since > 2 * bar; }   // sem o passo: a cabeça pelo acorde
    return true;
  }
  // em que passo (0–15) do compasso estamos, pelo MIDI Clock (−1 sem clock)
  function stepInBar() {
    const fm = FM(); if (!fm || !fm.transportState) return -1;
    const T = fm.transportState(); if (!T.synced || !T.running || !T.live) return -1;
    const st = Math.round(T.ticks / 6 + (now() - T.lastT) / (beatLen() / 4));
    return ((st % 16) + 16) % 16;
  }

  // ---------- o acorde no teclado ----------
  // tecla branca (0..NY-1 amarelo, NY.. creme) ou preta (pela branca da direita) de cada nota
  function keysOf(notes, base, off, nW) {
    const out = [];
    for (const m of notes) {
      let rel = m - base; while (rel < 0) rel += 12;
      const s = rel % 12, w = WHITE_OF[s], b = BLACK_OF[s];
      let i = Math.floor(rel / 12) * 7 + (w >= 0 ? w : b);
      while (i >= nW) i -= 7;
      if (i < 0) continue;
      out.push(w >= 0 ? { w: off + i } : { b: off + i });
    }
    return out;
  }
  function chordOf(c) {
    const semis = Number.isFinite(c.rawPitch) ? clamp(Math.round(c.rawPitch) - 64, -24, 24) : Math.round((c.pitch || 0) * 24);
    const note = (Number.isFinite(c.note) ? c.note : 60) + semis;
    if (harm === 'knob') {   // o tipo de acorde do SHAPE do Cycles (valor exato, 38 faixas)
      const shRaw = Number.isFinite(c.rawShape) ? c.rawShape : Math.round(clamp(c.shape, 0, 1) * 127), ci = clamp(Math.floor(shRaw * CHORDS.length / 128), 0, CHORDS.length - 1);
      return { name: NOTE[((note % 12) + 12) % 12] + ' ' + CHORDS[ci][0], notes: CHORDS[ci][1].map((s) => note + s) };
    }
    // A HARMONIA DA APRESENTAÇÃO (fixa, automática): trigs 1, 4 e 8 = Dó menor; trig 14 = Si♭ maior — sempre na
    // mesma altura, não importa a nota, o PITCH, o SWEEP ou o som. O trig 14 é reconhecido pelo RITMO do próprio
    // acorde: é o único que vem depois de um intervalo de 6 passos (os outros vêm depois de 3 ou 4); no começo
    // (sem 3 acordes ainda), pelo passo do Pattern Scan / do clock. O SHAPE abre/inverte o acorde.
    const bb = isBb(c, Number.isFinite(c.at) ? c.at : now());   // pelo tempo musical do trig (previsto ou real), não pela hora em que o visual sai
    return { name: bb ? 'B♭ maior' : 'C menor', notes: voicing(bb ? [58, 62, 65] : [60, 63, 67], st5(c.shape)) };
  }
  const CH_ON = [];   // quando os últimos acordes caíram (um por trig)
  let lastBb = false, downT = -99;   // downT: a cabeça do compasso pelo acorde (o que vem depois do Si♭ é o trig 1)
  function isBb(c, t) {
    const sl = beatLen() / 4, prev = CH_ON.length ? CH_ON[CH_ON.length - 1] : -99;
    if (t - prev < Math.max(0.06, sl * 0.6)) return lastBb;     // a mesma batida (retrig, nota repetida): o mesmo acorde
    if (t - prev > 4 * 4 * beatLen()) CH_ON.length = 0;          // depois de uma pausa longa, recomeça a contar
    CH_ON.push(t); if (CH_ON.length > 6) CH_ON.shift();
    const n = CH_ON.length;
    if (n >= 4) {   // o intervalo até este acorde contra os 3 de antes: o de 6 passos é bem maior que os de 3 e 4
      const g = CH_ON[n - 1] - CH_ON[n - 2], before = Math.max(CH_ON[n - 2] - CH_ON[n - 3], CH_ON[n - 3] - CH_ON[n - 4], n >= 5 ? CH_ON[n - 4] - CH_ON[n - 5] : 0);
      const wasBb = lastBb; lastBb = g >= before * 1.4;
      if (wasBb && !lastBb) downT = t;
    } else {   // a 1ª volta (menos de 4 acordes): pelo passo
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
    // FESTA LÁ EM CIMA se forma no kick: uma letra por batida (na ordem do SWEEP)
    if (TT.n < NT) { if (TT.n === 0) { nameI = 0; prevI = -2; nSw = st5(c.sweep); nSeed = (R() * 97) | 0; } add(TT, t); if (TT.n === NT) swT = t; }   // inteiro: fica pelo menos 1 compasso
    // com FESTA LÁ EM CIMA inteiro e o baixo tocando, a palavra troca DE COMPASSO EM COMPASSO, na cabeça do compasso
    // (o kick do trig 1, pelo passo do Pattern Scan; sem o passo, quando passa 1 compasso desde a última troca)
    else if (bassIn(t) && barDue(c, t)) { prevI = nameI; nameI = (nameI + 1) % TITLES(); swT = t; armed = false; nSw = st5(c.sweep); nSeed = (R() * 97) | 0; counts.names++; }
    shocks.push({ t0: t, v: (0.6 + 0.4 * v) * intensity, dir: st5(c.sweep), el: c.contour, life: ANC(c.decay, [0.08, 0.14, 0.22, 0.36, 0.6]), frag: c.dist }); if (shocks.length > 4) shocks.shift();
    camI = (camI + 1) % CAM.length; camYawT = CAM[camI][0]; camPitchT = CAM[camI][1];   // a câmera muda de ângulo na batida
  }
  function chord(v, c) {
    const t = now(); counts.chords++; last.chord = t; lastChordT = t;
    const ch = chordOf(c); chordName = ch.name; chordNotes = ch.notes;
    hlCol = st5(c.color); keyFrom = st5(c.sweep); pressLife = ANC(c.decay, [0.12, 0.25, 0.45, 0.9, 1.8]); kbDir = st5(c.sweep); kbEl = c.contour;
    // o teclado aparece inteiro no primeiro acorde (as duas faixas, a moldura e o papel)
    if (kOn.indexOf(0) >= 0) { for (let id = 0; id < NK; id++) if (!kOn[id]) { kOn[id] = 1; kIn[id] = t + (id < NY ? id : id - NY) * 0.006; } while (FR.n < 5) add(FR, t + FR.n * 0.025); }
    for (let id = 0; id < NK; id++) keyTiltA[id] = c.dist > 0.02 ? (R() - 0.5) * c.dist * 0.4 : 0;
    // o ataque: as teclas do acorde afundam e acendem na hora (as de antes sobem na hora)
    for (let i = 0; i < NK; i++) { if (pressEnd[i] > t) pressEnd[i] = t; if (pressBEnd[i] > t) pressBEnd[i] = t; }
    for (const k of [...keysOf(chordNotes, 48, 0, NY), ...keysOf(chordNotes, 60, NY, NC)]) {
      if (k.b != null) { pressB[k.b] = t; pressBEnd[k.b] = t + pressLife; } else { press[k.w] = t; pressEnd[k.w] = t + pressLife; }
    }
    pressV = 0.6 + 0.4 * v; kbHitT = t; kbHitV = (0.6 + 0.4 * v) * intensity; counts.notes += chordNotes.length;
    kbTurnT = (counts.chords % 2 ? 1 : -1) * 0.22 * persp;   // o teclado vira um pouco a cada acorde
  }
  // a cor nova entra como tinta (SHAPE: mancha, faixa, persiana, ladrilhos 3D, corte)
  function startTrans(to, t, shape, from, soft2, dur, dist = 0) {
    tr = { t0: t, dur, shape, from: curPal.bg, to: PALS[to].bg, p2: PALS[to].p2, org: from, soft: soft2, dist, seed: R() * 1000, cx: 0.2 + R() * 0.6, cy: 0.2 + R() * 0.6 };
    pal = to; palDur = dur; counts.colors++; armed = true;   // trocou a cor: o próximo kick troca o nome
  }
  function snare(v, c) {
    const t = now(); counts.snares++; last.snare = t;
    const org = st5(c.color);
    let to = pal;
    if (org === 0) to = (pal + 1) % PALS.length; else if (org === 1) to = LIGHTP.filter((i) => i !== pal)[(R() * 3) | 0]; else if (org === 2) to = DARKP.find((i) => i !== pal) ?? 1; else if (org === 3) to = pal === 5 ? 0 : 5; else to = (pal + 1 + ((R() * (PALS.length - 1)) | 0)) % PALS.length;
    startTrans(to, t, st5(c.shape), st5(c.sweep), c.contour, ANC(c.decay, [0.04, 0.08, 0.15, 0.3, 0.6]), c.dist);
    misreg = Math.max(misreg, (1.5 + c.dist * 12) * persp * (0.6 + 0.4 * v)); misregT = R() * TAU;
  }
  function perc(v, c) {
    const t = now(); counts.percs++; last.perc = t;
    fortCol = st5(c.color); hopShape = st5(c.shape); hopEl = c.contour; fortSk = c.dist; hopDur = ANC(c.decay, [0.08, 0.15, 0.25, 0.4, 0.7]);
    if (FO.n === 0) { fOrdF = orderOf(9, st5(c.sweep)); for (let r = 0; r < 9; r++) rankF[fOrdF[r]] = r; }
    if (FO.n < 9) { const i = fOrdF[FO.n]; add(FO, t); hopT[i] = t; return; }       // FORTALEZA, uma letra por batida, carimbada
    hopI = (hopI + 1) % 9; hopT[fOrdF[hopI]] = t;                                     // pronta: uma letra pula
  }
  function hat(v, c) {
    const t = now(); counts.hats++; last.hat = t;
    if (SG.n === 0) add(SG, t);
    grainL = Math.min(1, grainL + 0.06);
    mqKind = st5(c.color); mqLen = 0.25 + c.shape * 0.6; mqEl = c.contour; mqJit = c.dist; mqDec = ANC(c.decay, [0.04, 0.08, 0.15, 0.3, 0.6]);
    const sw = st5(c.sweep);   // a moldura anda um passo: horário, anti-horário, vai e volta, salto, sorteio
    if (sw === 0) mq += 1; else if (sw === 1) mq -= 1; else if (sw === 2) { if (counts.hats % 8 === 0) mqDir = -mqDir; mq += mqDir; } else if (sw === 3) mq += 3; else mq += 1 + ((R() * 5) | 0);
    mqT = t; mqSeed = R() * 1000;
    dust(v, c, t);
  }
  // poeira de tinta (sai do recorte que andou)
  function dust(v, c, t) {
    const n = Math.round((1 + 5 * v) * (0.5 + 0.5 * intensity)), kind = st5(c.color), mode5 = st5(c.sweep), life = ANC(c.decay, [0.3, 0.6, 1, 1.6, 2.6]);
    const pos = segPos(mq / 40);
    for (let i = 0; i < n; i++) {
      const p = PT.find((q) => !q.on); if (!p) break;
      p.on = true; p.born = t; p.life = life * (0.7 + R() * 0.6); p.kind = kind; p.mode = mode5; p.x = pos[0] + (R() - 0.5) * 20; p.y = pos[1] + (R() - 0.5) * 20;
      const a = R() * TAU, sp = (30 + R() * 70) * (1 + c.dist * 1.5);
      p.vx = Math.cos(a) * sp; p.vy = Math.sin(a) * sp; if (mode5 === 1) { p.vx *= 0.3; p.vy = -Math.abs(p.vy) - 18; } else if (mode5 === 2) { p.vx = (R() < 0.5 ? -1 : 1) * (60 + R() * 80); p.vy *= 0.2; } else if (mode5 === 3) { p.ox = p.x; p.oy = p.y; p.ang = a; p.rad = 3; }
      p.s = (1.8 + R() * 2.8) * (1 + c.shape * 1.4); p.vib = c.contour; p.c = (kind + ((R() * 2) | 0)) % 4; p.rot = R() * TAU; p.ph = R() * TAU;
    }
  }
  function bass(v, c) {
    const t = now(); counts.basses++; last.bass = t;
    lineFrom = st5(c.sweep); lineSoft = c.contour;
    add(LI, t);                                                                 // uma linha por nota
    if (LI.n >= 8) add(BA, t);                                                  // com as ondas formadas, o "05 anos"
    waveAT = Math.min(2.6, waveAT + (0.4 + 0.6 * v) * intensity); waveShape = st5(c.shape); waveDir = c.color > 0.5 ? -1 : 1;
    waveK = ANC(c.decay, [6, 3.5, 2, 1.2, 0.6]); waveTrem = Math.max(waveTrem, c.dist);
    wavePhT += 0.9 * waveDir;                                                    // a onda anda um passo
    orb = Math.min(1.6, orb + (0.4 + 0.6 * v) * intensity); orbMode = st5(c.sweep); orbDir = waveDir; orbK = ANC(c.contour, [16, 11, 7, 4.5, 3]); btrem = Math.max(btrem, c.dist);
    orbAngT += Math.PI / 2 * orbDir;                                             // e o 05 anos anda um quarto da órbita
  }
  function echo(type, v, c) {   // réplicas de delay/reverb: mexem, não montam
    counts.echoes++; const t = now();
    if (type === 'kick') { if (TT.n) { shocks.push({ t0: t, v: v * 0.35 * intensity, dir: st5(c.sweep), el: c.contour, life: 0.12, frag: 0 }); if (shocks.length > 4) shocks.shift(); } }
    else if (type === 'bass') { waveAT = Math.min(2.6, waveAT + 0.15 * v); orb = Math.min(1.6, orb + 0.12 * v); }
    else if (type === 'snare') misreg = Math.max(misreg, 3 * persp);
    else if (type === 'chord') { kbHitT = t; kbHitV = 0.3 * v; }
    else if (type === 'hat') grainL = Math.min(1, grainL + 0.02);
    else if (type === 'perc' && FO.n === 9) { hopI = (hopI + 1) % 9; hopT[fOrdF[hopI]] = t; }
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
    // o baixo saiu: volta FESTA LÁ EM CIMA; tudo calado: o título sai
    if (nameI > 0 && (!bassIn(t) || t - last.kick > idle)) { prevI = nameI; nameI = 0; swT = t; armed = false; }
    go('kick', () => remove(TT, t));                         // o kick saiu: FESTA LÁ EM CIMA se desfaz, letra por letra
    go('bass', () => { if (!remove(BA, t)) remove(LI, t); });
    go('chord', () => { for (let id = 0; id < NK; id++) if (kOn[id]) { kOn[id] = 0; kOut[id] = t; } while (FR.n) remove(FR, t); });
    go('snare', () => { if (pal !== 0 && !tr) { startTrans(0, t, 4, 0, 0, 0.3); armed = false; } });   // a caixa saiu: volta a tinta do cartaz
    go('hat', () => { remove(SG, t); grainL = Math.max(0, grainL - 0.08); });
    go('perc', () => remove(FO, t));
  }

  // ---------- desenho ----------
  const L0 = { W: 1, H: 1, tx: 0, ty: 0, tw: 1, th: 1, px: 0, py: 0, pw: 1, ph: 1, port: false };
  const letters = [], OLD = [];
  const metrics = new Map();
  function letterW(ctx, ch, size, font = TITLE) { const k = ch + '|' + size + '|' + (font === TITLE ? 0 : 1); let w = metrics.get(k); if (w == null) { ctx.font = `${size}px ${font}`; w = ctx.measureText(ch).width; metrics.set(k, w); } return w; }
  function layout(W, H) {
    const port = H > W * 1.05, m = Math.min(W, H) * 0.04;
    L0.W = W; L0.H = H; L0.port = port;
    L0.tx = m; L0.ty = m; L0.tw = W - 2 * m; L0.th = H * 0.2;
    L0.px = m; L0.py = L0.ty + L0.th + H * 0.04; L0.pw = W - 2 * m; L0.ph = H - m - L0.py - H * 0.03;
  }
  // as letras de um nome do lineup: "(MG)" pequeno; nome curto ganha espaço entre as letras; no
  // celular, nome comprido quebra em duas linhas
  function nameLetters(ctx, name, out) {
    out.length = 0;
    const chars = []; name.replace(/([^()]+)|\(([^)]*)\)/g, (m, a, b) => { for (const ch of a != null ? a : '(' + b + ')') chars.push({ ch, small: a == null }); return m; });
    while (chars.length && chars[chars.length - 1].ch === ' ') chars.pop();
    let lines = [chars];
    if (L0.port && chars.length > 9) { let best = -1, bd = 1e9; chars.forEach((c, i) => { if (c.ch === ' ' && !c.small && Math.abs(i - chars.length / 2) < bd) { bd = Math.abs(i - chars.length / 2); best = i; } }); if (best > 0) lines = [chars.slice(0, best), chars.slice(best + 1)]; }
    const SM = 0.42, lh = L0.th / lines.length;
    let size = lh / 0.88;
    for (const ln of lines) { let w = 0; for (const c of ln) w += letterW(ctx, c.ch, 100) * (c.small ? SM : 1); size = Math.min(size, L0.tw / (w / 100)); }
    size = Math.floor(size);
    lines.forEach((ln, li) => {
      // o espaço entre as letras só no nome (o "(RJ)" fica junto)
      let w = 0, gaps = 0; ln.forEach((c, i) => { w += letterW(ctx, c.ch, Math.max(6, Math.round(size * (c.small ? SM : 1)))); if (i < ln.length - 1 && !c.small && !ln[i + 1].small) gaps++; });
      const extra = w < L0.tw * 0.55 && gaps ? Math.min(size * 0.45, (L0.tw * 0.7 - w) / gaps) : 0, tot = w + extra * gaps;
      let x = L0.tx + (L0.tw - tot) / 2;
      const base = L0.ty + lh * (li + 1) - lh * 0.02;
      ln.forEach((c, i) => { const sz = Math.max(6, Math.round(size * (c.small ? SM : 1))), cw = letterW(ctx, c.ch, sz); if (c.ch !== ' ') out.push({ ch: c.ch, x: x + cw / 2, y: base - (c.small ? size * 0.04 : 0), w: cw, h: sz * 0.74, size: sz }); x += cw + (i < ln.length - 1 && !c.small && !ln[i + 1].small ? extra : 0); });
    });
    return out;
  }
  // o soco do kick passando pelas letras (SWEEP: de onde), seco
  function shockAt(i, n, t, s) {
    const u = n > 1 ? i / (n - 1) : 0.5, d = s.dir === 0 ? Math.abs(u - 0.5) * 2 : s.dir === 1 ? u : s.dir === 2 ? 1 - u : s.dir === 3 ? (i % 2) * 0.5 : Math.sin(u * Math.PI);
    return s.v * punch(t - s.t0 - d * 0.04, s.life, s.el);
  }
  // R3 (opcional): { yaw: giro em torno do eixo de pé, pitch: aceno pra frente, dep: volume em px, col: cor do volume }
  function drawGlyph(ctx, P, L, a, style, fragAmt, R3) {
    ctx.save();
    ctx.translate(L.x, L.y);
    let sx = 1, sy = 1, sk = 0, dy = 0;
    if (dType === 0) { sx = sy = 1 + a * 0.18; }
    else if (dType === 1) { sy = 1 + a * 0.32; sx = 1 - a * 0.08; }
    else if (dType === 2) { sk = a * 0.28; }
    else if (dType === 3) { dy = -a * L.h * 0.16; }
    else { sy = 1 + a * 0.3; }
    if (dType === 4) { ctx.translate(0, -L.h); ctx.scale(1, sy); ctx.translate(0, L.h); } else ctx.translate(0, dy);
    ctx.transform(sx, 0, -sk - (L.skew || 0), dType === 4 ? 1 : sy, 0, 0);
    let ox = 0, oy = 0, nL = 0;
    if (R3) {   // 3D: o lado que se afasta encolhe e o volume aparece do lado que virou
      const cy = Math.abs(Math.cos(R3.yaw)), cp = Math.abs(Math.cos(R3.pitch));
      ctx.translate(0, -L.h * 0.5); ctx.scale(Math.max(0.04, cy), Math.max(0.04, cp)); ctx.translate(0, L.h * 0.5);
      if (R3.dep > 0.6) { ox = (E3.x + Math.sin(R3.yaw) * 1.1) * R3.dep / Math.max(0.25, cy); oy = (E3.y + Math.sin(R3.pitch) * 1.1) * R3.dep / Math.max(0.25, cp); nL = clamp(Math.round(Math.hypot(ox * cy, oy * cp) / 1.6), 2, 10); }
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
  // a ordem em que as letras de FESTA LÁ EM CIMA nascem (SWEEP): da esquerda, da direita, do meio, das pontas, sorteio
  function rankOf(i, n) {
    const cc = (n - 1) / 2;
    if (nSw === 1) return n - 1 - i;
    if (nSw === 2 || nSw === 3) { const idx = Array.from({ length: n }, (_, j) => j).sort((x, y) => (nSw === 2 ? 1 : -1) * (Math.abs(x - cc) - Math.abs(y - cc)) || x - y); return idx.indexOf(i); }
    if (nSw === 4) { const idx = Array.from({ length: n }, (_, j) => j).sort((x, y) => ((x * 7 + nSeed) % n) - ((y * 7 + nSeed) % n)); return idx.indexOf(i); }
    return i;
  }
  // o lineup: o nome atual (o de antes vira e some quando o kick troca); cada kick dá um soco
  function drawTitle(ctx, P, t, vis) {
    let any = false; for (let i = 0; i < NT; i++) if (shown(TT, i, t, fDur) > 0) { any = true; break; }
    if (!any) return;
    const pres = 1, dep3 = L0.th * 0.07 * persp, sw = t - swT, festa = nameI === 0;
    nameLetters(ctx, nameOf(nameI), letters);
    const n = letters.length, stg = Math.min(0.02, 0.14 / Math.max(1, n));
    const oldOn = prevI > -2 && sw < 0.12;
    if (oldOn) nameLetters(ctx, nameOf(prevI), OLD);
    const skew = (vis.geom || 0) * 0.3, mr = misreg;
    ctx.save(); ctx.globalAlpha *= pres;
    for (let pass = mr > 0.5 ? 0 : 1; pass < 2; pass++) {
      const Pp = pass === 0 ? { ...P, ink: P.p2 } : P;
      if (pass === 0) { ctx.save(); ctx.translate(Math.cos(misregT) * mr, Math.sin(misregT) * mr); }
      if (oldOn) for (let j = 0; j < OLD.length; j++) {   // o nome de antes vira de lado e some, rápido
        const o = clamp((sw - j * stg * 0.5) / 0.05, 0, 1); if (o >= 1) continue;
        const L = OLD[j]; L.skew = skew;
        drawGlyph(ctx, Pp, L, 0, pass ? tStyle : 0, 0, { yaw: o * 1.55 * (j % 2 ? 1 : -1), pitch: 0, dep: pass ? dep3 : 0 });
      }
      for (let i = 0; i < n; i++) {   // o nome novo entra virando, letra a letra na ordem do SWEEP (em ~1/16)
        const cc = (n - 1) / 2, r = nSw === 0 ? i : nSw === 1 ? n - 1 - i : nSw === 2 ? Math.abs(i - cc) * 2 : nSw === 3 ? (cc - Math.abs(i - cc)) * 2 : (i * 7 + nSeed) % n;   // a ordem das letras (SWEEP)
        // FESTA LÁ EM CIMA: cada letra aparece na sua batida do kick (rank = a ordem do SWEEP); os nomes: viram juntos
        const kf = festa ? shown(TT, festa ? rankOf(i, n) : 0, t, fDur) : 1, ks = prevI > -2 ? clamp((sw - 0.04 - r * stg) / 0.06, 0, 1) : 1, k = Math.min(kf, ks); if (k <= 0) continue;
        let a = 0, fr = 0; for (const s of shocks) { const v = shockAt(i, n, t, s); a += v; fr = Math.max(fr, s.frag * Math.abs(v)); }
        const L = letters[i]; L.skew = skew; L.rot = 0;
        const ent = festa && !isOut(TT, rankOf(i, n)) ? 1 - kf : 0;   // a letra chega fazendo o gesto do SHAPE, com o balanço do CONTOUR e as fatias da DISTORTION
        if (ent > 0) { a += ent * 0.9; fr = Math.max(fr, fSk * ent); if (fWob > 0.05) L.rot = fWob * 0.35 * Math.sin(ent * Math.PI * 3) * ent; }
        drawGlyph(ctx, Pp, L, a, pass ? tStyle : 0, pass ? fr : 0, { yaw: (1 - k) * 1.5 * (i % 2 ? 1 : -1), pitch: clamp(a * 0.35, 0, 0.8), dep: pass ? dep3 : 0 });
      }
      if (pass === 0) ctx.restore();
    }
    ctx.restore();
  }
  // o "05 anos" (baixo): entra letra por letra, girando como moeda; anda na órbita a cada nota
  function drawBadge(ctx, P, t, dt) {
    let any = false; for (let i = 0; i < BA.max; i++) if (shown(BA, i, t, 0.25) > 0) { any = true; break; }
    if (!any) return;
    const ax = L0.px + L0.pw * (L0.port ? 0.66 : 0.74), ay = L0.py + L0.th * 0.08, r = L0.th * 0.3 * orb;
    let tx = 0, ty = 0; const a = orbAng;
    if (orbMode === 0) { tx = Math.cos(a) * r; ty = Math.sin(a) * r * 0.6; } else if (orbMode === 1) { tx = Math.sin(a) * r; ty = Math.sin(a * 2) * r * 0.4; }
    else if (orbMode === 2) { tx = Math.sin(a) * r * 1.4; } else if (orbMode === 3) { ty = -Math.abs(Math.sin(a)) * r; } else { const rr = r * (0.5 + 0.5 * Math.sin(a * 0.5)); tx = Math.cos(a) * rr; ty = Math.sin(a) * rr; }
    bvx += (orbK * orbK * (tx - bx) - 2 * orbK * 0.9 * bvx) * dt; bvy += (orbK * orbK * (ty - by) - 2 * orbK * 0.9 * bvy) * dt; bx += bvx * dt; by += bvy * dt;
    const size = Math.min(L0.th * 0.68, L0.pw * 0.09), dk = dark(P), wob = btrem > 0.02 ? btrem * 4 : 0;
    ctx.save(); ctx.translate(ax + bx + Math.sin(t * 7) * wob, ay + by + Math.cos(t * 6) * wob); ctx.rotate(-0.14 + Math.sin(orbAng * 0.5) * 0.2 * Math.min(1, orb) * orbDir);
    ctx.scale(Math.max(0.3, Math.cos(Math.sin(orbAng) * 0.55 * Math.min(1, orb))), 1);   // o selo vira em 3D com a órbita
    ctx.font = `${size}px ${SCRIPT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    let w = 0; for (const ch of ANOS) w += letterW(ctx, ch, size, SCRIPT) * 0.98;
    const exx = E3.x * size * 0.07 * persp, eyy = E3.y * size * 0.07 * persp;
    let x = -w / 2, gi = 0;
    for (const ch of ANOS) {
      const cw = letterW(ctx, ch, size, SCRIPT) * 0.98;
      if (ch !== ' ') {
        const k = shown(BA, gi, t, 0.25); gi++;
        if (k > 0) {
          const spin = (1 - k) * Math.PI * 1.5 * (isOut(BA, gi - 1) ? -1 : 1), cs = Math.cos(spin), back = cs < 0;   // a moeda: um giro e meio, rápido
          ctx.save(); ctx.globalAlpha *= Math.min(1, k * 2); ctx.translate(x + cw / 2, 0); ctx.scale(Math.max(0.05, Math.abs(cs)), 1);
          const sx = Math.sin(spin) * size * 0.06;
          ctx.lineWidth = size * 0.16; ctx.strokeStyle = dk; ctx.fillStyle = dk;
          for (let q = 3; q >= 1; q--) { ctx.strokeText(ch, (exx + sx) * q / 3 / Math.max(0.3, Math.abs(cs)), eyy * q / 3); ctx.fillText(ch, (exx + sx) * q / 3 / Math.max(0.3, Math.abs(cs)), eyy * q / 3); }
          ctx.lineWidth = size * 0.07; ctx.strokeText(ch, 0, 0); ctx.fillStyle = back ? P.p2 : P.cream; ctx.fillText(ch, 0, 0);
          ctx.restore();
        }
      }
      x += cw;
    }
    ctx.restore();
  }
  const wf = (x) => { const s = waveShape; if (s === 0) return Math.sin(x); if (s === 1) return (2 / Math.PI) * Math.asin(Math.sin(x)); if (s === 2) return Math.tanh(Math.sin(x) * 2.2); if (s === 3) return Math.sin(x) * 0.75 + Math.sin(x * 2) * 0.25; return Math.sin(x) * 0.6 + Math.sin(x * 2.3 + 1) * 0.4; };
  // o quadro (num canvas próprio, transparente)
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
    const paper = shown(FR, 4, t, 0.1);
    if (paper > 0) { g.globalAlpha = paper; g.fillStyle = P.cream; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
    const A = waveA * (0.7 + 0.3 * persp) * (1 + (vis.persp || 0) * 0.5), ph = wavePh, persp3 = Math.min(1.6, persp);
    // as linhas onduladas: verdes embaixo (o chão), azuis em cima (o teto); cada uma se desenha rápido ao entrar
    for (let k = 0; k < NL; k++) {
      const green = k % 2 === 0, j = k >> 1;
      if (green && j >= NG) continue; if (!green && j >= NB) continue;
      const e = shown(LI, k, t, 0.12 + lineSoft * 0.3); if (e <= 0) continue;
      const prog = isOut(LI, k) ? 1 : e;
      g.fillStyle = green ? P.grn : P.blu; g.globalAlpha = isOut(LI, k) ? e : 1;
      const x0 = green ? 0 : 0.5, x1 = green ? 0.62 : 1, y0 = green ? 0.56 + j * 0.034 : 0.04 + j * 0.03;
      let u0 = 0, u1 = 1;
      if (lineFrom === 0) u1 = prog; else if (lineFrom === 1) u0 = 1 - prog; else if (lineFrom === 2) { u0 = 0.5 - prog / 2; u1 = 0.5 + prog / 2; } else if (lineFrom === 3) { u0 = (1 - prog) * 0.5; u1 = 1 - (1 - prog) * 0.5; } else { u0 = 0; u1 = prog; }
      if (u1 - u0 < 0.01) continue;
      const N = 40, trm = waveTrem > 0.02 ? waveTrem : 0;
      const far = green ? 1 - j / (NG - 1) : j / (NB - 1), sc = 1 / (1 + far * 0.9 * persp3), hx = W * ((green ? 0.31 : 0.75) + Math.sin(camYaw) * 0.12), hy = H * ((green ? 0.47 : 0.5) + Math.sin(camPitch) * 0.08);
      for (let i = 0; i < N; i++) {
        const u = u0 + (u1 - u0) * i / (N - 1);
        const X = (x0 + u * (x1 - x0)) * W, Y = (y0 + (green ? 0.045 : 0.032) * wf(u * (green ? 7 : 9) + (green ? -1 : 1) * ph + j * 0.22) * A * (green ? 1 : 0.4 + u)) * H + (trm ? Math.sin(t * 9 + i * 0.9 + j) * trm * 2.5 : 0);
        RX[i] = hx + (X - hx) * sc; RY[i] = hy + (Y - hy) * sc;
      }
      brush(g, N, Math.max(0.8, H * (green ? 0.0045 : 0.0035)) * (lineFrom === 4 ? 0.6 + 0.4 * Math.sin(j) : 1) * (0.35 + 0.65 * sc));
    }
    g.globalAlpha = 1;
    keyboard(g, W, H, P, [0.02, 0.12], [1.05, 0.66], 0.3, 0, NY, P.yel, t, vis);
    keyboard(g, W, H, P, [0.3, 1.12], [1.08, 0.5], 0.27, NY, NC, P.cream, t, vis);
  }
  // um teclado em 3D: tábua em faixa diagonal com teclas de verdade; o ataque do acorde afunda e acende as
  // teclas na hora e dá um tranco no teclado (SWEEP: afunda, esquerda, direita, inclina, torce)
  const sideCache = new Map();
  const sideOfCol = (c, P) => { const k = c + P.ink; let v = sideCache.get(k); if (!v) { if (sideCache.size > 64) sideCache.clear(); v = mixHex(c, lum(c) > 0.35 ? '#1c1a15' : P.ink, 0.45); sideCache.set(k, v); } return v; };
  const QX = new Float32Array(8), QY = new Float32Array(8);
  function block(g, n) {   // QX/QY[0..n-1] = base, [n..2n-1] = topo: laterais (escuras) e topo
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; g.beginPath(); g.moveTo(QX[i], QY[i]); g.lineTo(QX[j], QY[j]); g.lineTo(QX[n + j], QY[n + j]); g.lineTo(QX[n + i], QY[n + i]); g.closePath(); g.fill(); g.stroke(); }
  }
  const keyShown = (id, t) => (kOn[id] ? smooth((t - kIn[id]) / 0.08) : 1 - smooth((t - kOut[id]) / 0.12));
  const downOf = (p0, p1, t) => (t < p0 ? 0 : t < p1 ? 1 : 1 - smooth((t - p1) / 0.05));   // afunda na hora, sobe rápido
  function keyboard(g, W, H, P, a, b, wid, off, N, col, t, vis) {
    const ax = a[0] * W, ay = a[1] * H, bx2 = b[0] * W, by2 = b[1] * H, L = Math.hypot(bx2 - ax, by2 - ay), ux = (bx2 - ax) / L, uy = (by2 - ay) / L, vx = -uy, vy = ux, hw = wid * H / 2;
    const kw = L / N, mag = vis.magnet || 0, hl = [P.p2, P.blu, P.grn, P.bg, P.ink][hlCol], flashC = mixHex(hl, '#ffffff', 0.4);
    const jk = kbHitV * punch(t - kbHitT, 0.22, kbEl);   // o tranco do ataque
    const cxk = (ax + bx2) / 2, cyk = (ay + by2) / 2, f = Math.max(W, H) * 1.7;
    let yawK = kbTurn * (off ? -1 : 1) + camYaw * 0.25, pitK = camPitch * 0.3, shift = 0, sink = 0;
    if (kbDir === 0) sink = jk; else if (kbDir === 1) shift = -jk * kw * 0.8; else if (kbDir === 2) shift = jk * kw * 0.8; else if (kbDir === 3) pitK += jk * 0.3; else yawK += jk * 0.3;
    const syw = Math.sin(yawK), cyw = Math.cos(yawK), spt = Math.sin(pitK), cpt = Math.cos(pitK), th = hw * 0.26 * persp;
    // ponto da tábua: s ao longo, v de lado, h pra cima (na direção contrária à profundidade da tela)
    const P3 = (s, v, h, o) => { const sl = s + shift - L / 2, z = sl * syw + v * spt, sc = f / (f + z), X = (ux * sl * cyw + vx * v * cpt) * sc, Y = (uy * sl * cyw + vy * v * cpt) * sc; QX[o] = cxk + X - E3.x * h * sc; QY[o] = cyk + Y - E3.y * h * sc; };
    const dk = dark(P);   // pretas e contorno sempre escuros (mesmo com a tinta clara)
    g.lineWidth = Math.max(1, H * 0.003); g.strokeStyle = dk;
    const vis2 = new Float32Array(N), hgt = new Float32Array(N), asc = ux * E3.x + uy * E3.y > 0;   // ordem de desenho: de trás pra frente
    for (let q = 0; q < N; q++) {
      const i = asc ? q : N - 1 - q, id = off + i, e = keyShown(id, t); vis2[i] = e; if (e <= 0) continue;
      const out = !kOn[id];
      const down = downOf(press[id], pressEnd[id], t) * pressV + (mag > 0.2 ? Math.max(0, Math.sin(t * 2 - i * 0.6)) * mag * 0.4 : 0);
      let ds = 0, dv = 0, up = 0; const u = out ? 0 : 1 - e;
      if (keyFrom === 0) up = hw * 2.5 * u; else if (keyFrom === 1) ds = -kw * 3 * u; else if (keyFrom === 2) ds = kw * 3 * u; else if (keyFrom === 3) dv = -hw * 1.2 * u; else dv = hw * 1.2 * u;   // de onde as teclas chegam
      const h = th * clamp(1 - 0.85 * Math.min(1, down) - 0.35 * sink, 0.06, 1.2) + up, tl = keyTiltA[id] * kw * 2.5;
      hgt[i] = h;
      const s0 = i * kw + kw * 0.04 + ds, s1 = (i + 1) * kw - kw * 0.04 + ds;
      g.globalAlpha = e;
      const kc = down > 0.3 ? (t - press[id] < 0.09 ? flashC : hl) : col;   // acende no ataque
      P3(s0 - tl, -hw + dv, up, 0); P3(s1 - tl, -hw + dv, up, 1); P3(s1 + tl, hw + dv, up, 2); P3(s0 + tl, hw + dv, up, 3);
      P3(s0 - tl, -hw + dv, h, 4); P3(s1 - tl, -hw + dv, h, 5); P3(s1 + tl, hw + dv, h, 6); P3(s0 + tl, hw + dv, h, 7);
      g.fillStyle = sideOfCol(kc, P); block(g, 4);
      g.fillStyle = kc; g.beginPath(); g.moveTo(QX[4], QY[4]); g.lineTo(QX[5], QY[5]); g.lineTo(QX[6], QY[6]); g.lineTo(QX[7], QY[7]); g.closePath(); g.fill(); g.stroke();
      if (rec) rec.push({ top: [QX[4], QY[4], QX[5], QY[5], QX[6], QY[6], QX[7], QY[7]], ex: QX[0] - QX[4], ey: QY[0] - QY[4], col: kc, side: sideOfCol(kc, P), line: dk, pressed: down > 0.3, black: false });
    }
    // as pretas: mais altas, por cima das brancas; as do acorde afundam e acendem
    for (let q = 1; q < N; q++) {
      const i = asc ? q : N - q, m = i % 7; if (m === 3 || m === 0) continue;
      const e = Math.min(vis2[i - 1], vis2[i]); if (e <= 0.05) continue;
      const dn = downOf(pressB[off + i], pressBEnd[off + i], t) * pressV, s = i * kw, bwid = kw * 0.32, h0 = (hgt[i - 1] + hgt[i]) / 2, h1 = h0 + th * 0.55 * (1 - 0.75 * dn);
      const bc = dn > 0.3 ? (t - pressB[off + i] < 0.09 ? flashC : hl) : dk;
      g.globalAlpha = e;
      P3(s - bwid, -hw, h0, 0); P3(s + bwid, -hw, h0, 1); P3(s + bwid, hw * 0.15, h0, 2); P3(s - bwid, hw * 0.15, h0, 3);
      P3(s - bwid, -hw, h1, 4); P3(s + bwid, -hw, h1, 5); P3(s + bwid, hw * 0.15, h1, 6); P3(s - bwid, hw * 0.15, h1, 7);
      g.fillStyle = sideOfCol(bc, { ink: P.cream }); block(g, 4);
      g.fillStyle = bc; g.beginPath(); g.moveTo(QX[4], QY[4]); g.lineTo(QX[5], QY[5]); g.lineTo(QX[6], QY[6]); g.lineTo(QX[7], QY[7]); g.closePath(); g.fill(); g.stroke();
      if (rec) rec.push({ top: [QX[4], QY[4], QX[5], QY[5], QX[6], QY[6], QX[7], QY[7]], ex: QX[0] - QX[4], ey: QY[0] - QY[4], col: bc, side: sideOfCol(bc, { ink: P.cream }), line: dk, pressed: dn > 0.3, black: true });
    }
    g.globalAlpha = 1;
  }
  // um ponto do contorno do quadro (u: 0–1 no sentido horário a partir do canto de cima à esquerda) e o lado
  function segPos(u) {
    const pw = L0.pw, ph = L0.ph, Pm = 2 * (pw + ph); let d = (((u % 1) + 1) % 1) * Pm;
    if (d < pw) return [L0.px + d, L0.py, 0]; d -= pw;
    if (d < ph) return [L0.px + pw, L0.py + d, 1]; d -= ph;
    if (d < pw) return [L0.px + pw - d, L0.py + ph, 2]; d -= pw;
    return [L0.px, L0.py + ph - d, 3];
  }
  function drawPanel(ctx, P, t, S, vis) {
    const pw = L0.pw, ph = L0.ph, D = S.DPR, cw = Math.max(2, Math.round(pw * D)), chh = Math.max(2, Math.round(ph * D));
    if (PC.width !== cw || PC.height !== chh) { PC.width = cw; PC.height = chh; pctx = PC.getContext('2d'); }
    pctx.setTransform(D, 0, 0, D, 0, 0);
    if (crashPending) rec = [];
    panelContent(P, t, pw, ph, vis);
    if (crashPending) { crashPending = false; buildCrash(t, P); rec = null; }
    ctx.drawImage(PC, 0, 0, cw, chh, L0.px, L0.py, pw, ph);
    // a moldura (vem com o teclado): os quatro lados se desenham rápido
    const lw = Math.max(1.5, Math.min(L0.W, L0.H) * 0.0056), x0 = L0.px, y0 = L0.py, x1 = x0 + pw, y1 = y0 + ph;
    const SIDES = [[x0, y0, x1, y0], [x1, y0, x1, y1], [x1, y1, x0, y1], [x0, y1, x0, y0]];
    ctx.strokeStyle = dark(P); ctx.lineWidth = lw; ctx.lineCap = 'square';
    for (let s = 0; s < 4; s++) {
      const e = shown(FR, s, t, 0.1); if (e <= 0) continue;
      const sd = SIDES[s], out = isOut(FR, s), k = out ? 1 : e;
      ctx.globalAlpha = out ? e : 1;
      ctx.beginPath(); ctx.moveTo(sd[0], sd[1]); ctx.lineTo(sd[0] + (sd[2] - sd[0]) * k, sd[1] + (sd[3] - sd[1]) * k); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // os recortes de ruído da moldura: andam um passo a cada hi-hat (seco)
    const sp = shown(SG, 0, t, 0.06);
    if (sp > 0) {
      const Pm = 2 * (pw + ph), segL = Pm / NSEG * mqLen * 0.5, sh = Math.max(5, Math.min(L0.W, L0.H) * 0.016), fl = punch(t - mqT, mqDec, 0);
      ctx.globalAlpha = sp;
      for (let k = 0; k < NSEG; k++) {
        const q = segPos(mq / 40 + k / NSEG), ang = q[2] * Math.PI / 2, jit = mqJit > 0.05 ? Math.sin(mqSeed + k * 7.1) * 0.5 * mqJit * sh * 2 : 0, zz = mqEl > 0.05 ? (k % 2 ? 1 : -1) * mqEl * sh * 1.2 : 0;
        const thk = sh * (1 + 0.8 * fl);
        ctx.save(); ctx.translate(q[0], q[1]); ctx.rotate(ang); ctx.translate(0, jit + zz);
        if (mqKind === 0) ctx.drawImage(speck, 0, -thk / 2, segL, thk);
        else if (mqKind === 4) { ctx.fillStyle = dark(P); for (let x = 0; x < segL; x += thk) ctx.fillRect(x, -thk / 2, thk * 0.5, thk); }
        else { ctx.fillStyle = [0, dark(P), P.p2, P.yel][mqKind]; ctx.fillRect(0, -thk / 2, segL, thk); }
        ctx.restore();
      }
      ctx.globalAlpha = 1;
    }
  }
  // o teclado vira pedaços: cada branca em 2 ou 3 (cortes tortos), as pretas inteiras; a moldura em barras.
  // A rachadura sai das teclas do último acorde e corre pelo teclado; cada pedaço salta, gira, vira em 3D e cai.
  function buildCrash(t, P) {
    const ox = L0.px, oy = L0.py, pieces = [], sc = L0.H / 720, span = Math.hypot(L0.pw, L0.ph);
    const cen = (a) => [(a[0] + a[2] + a[4] + a[6]) / 4, (a[1] + a[3] + a[5] + a[7]) / 4];
    let cx = 0, cy = 0, cn = 0; for (const k of rec) if (k.pressed) { const c = cen(k.top); cx += c[0]; cy += c[1]; cn++; }
    if (cn) { cx = cx / cn + ox; cy = cy / cn + oy; } else { cx = ox + L0.pw * 0.45; cy = oy + L0.ph * 0.35; }
    const lerp = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
    const piece = (poly, k, extra) => {
      const c = [0, 0]; for (const q of poly) { c[0] += q[0] / poly.length; c[1] += q[1] / poly.length; }
      const dx = c[0] - cx, dy = c[1] - cy, d = Math.hypot(dx, dy) || 1, sp = (140 + R() * 260) * sc;
      pieces.push({ pts: poly.map((q) => [q[0] - c[0], q[1] - c[1]]), c, vx: dx / d * sp + (R() - 0.5) * 60 * sc, vy: dy / d * sp * 0.4 - (260 + R() * 380) * sc,
        w: (R() - 0.5) * 9, fs: (R() - 0.5) * 12, delay: 0.04 + d / span * 0.5, col: k.col, side: k.side, line: k.line, ex: k.ex, ey: k.ey, broke: false, ...extra });
    };
    for (const k of rec) {
      const T = []; for (let i = 0; i < 4; i++) T.push([k.top[i * 2] + ox, k.top[i * 2 + 1] + oy]);
      if (k.black) { piece(T, k); continue; }
      const n = 2 + (R() < 0.45 ? 1 : 0); let f0 = 0, g0 = 0;   // corta ao longo da tecla (da ponta de trás até a da frente)
      for (let j = 1; j <= n; j++) {
        const f1 = j === n ? 1 : j / n + (R() - 0.5) * 0.18, g1 = j === n ? 1 : clamp(f1 + (R() - 0.5) * 0.25, 0.05, 0.95);
        piece([lerp(T[0], T[3], f0), lerp(T[1], T[2], g0), lerp(T[1], T[2], g1), lerp(T[0], T[3], f1)], k);
        f0 = f1; g0 = g1;
      }
    }
    // a moldura: cada lado em 3 barras
    const lw = Math.max(1.5, Math.min(L0.W, L0.H) * 0.0056), x0 = ox, y0 = oy, x1 = ox + L0.pw, y1 = oy + L0.ph, dk = dark(P);
    for (const [ax, ay, bx2, by2] of [[x0, y0, x1, y0], [x1, y0, x1, y1], [x1, y1, x0, y1], [x0, y1, x0, y0]]) {
      for (let j = 0; j < 3; j++) {
        const a = [ax + (bx2 - ax) * j / 3, ay + (by2 - ay) * j / 3], b = [ax + (bx2 - ax) * (j + 1) / 3, ay + (by2 - ay) * (j + 1) / 3], nx = -(b[1] - a[1]), ny = b[0] - a[0], nl = Math.hypot(nx, ny) || 1, h2 = lw / 2;
        piece([[a[0] + nx / nl * h2, a[1] + ny / nl * h2], [b[0] + nx / nl * h2, b[1] + ny / nl * h2], [b[0] - nx / nl * h2, b[1] - ny / nl * h2], [a[0] - nx / nl * h2, a[1] - ny / nl * h2]],
          { col: dk, side: dk, line: dk, ex: 0, ey: 0 }, { bar: true });
      }
    }
    crash = { t0: t, pieces, g: 2300 * sc, clearAt: t + 0.45, cleared: false };
    for (let id = 0; id < NK; id++) { kOn[id] = 0; kOut[id] = t - 1; }   // o teclado inteiro vira os pedaços (some na hora)
    while (FR.n) remove(FR, t);                                              // a moldura cai e o papel se apaga
    for (const p of PT) p.on = false;
  }
  function drawCrash(ctx, t) {
    let alive = 0;
    // o resto que ainda estava na tela sai junto: o fim fica limpo (só o fundo)
    if (!crash.cleared && t >= crash.clearAt) {
      crash.cleared = true;
      while (TT.n) remove(TT, t); while (FO.n) remove(FO, t); while (BA.n) remove(BA, t); while (LI.n) remove(LI, t); while (SG.n) remove(SG, t);
      grainL = 0; shocks = []; if (nameI > 0) { prevI = -2; nameI = 0; }
    }
    for (const p of crash.pieces) {
      const tau = t - crash.t0 - p.delay;
      let x = p.c[0], y = p.c[1], rot = 0, fl = 1;
      if (tau < 0) { const sh = (1 + tau / p.delay) * 1.6; x += Math.sin(t * 70 + p.c[1]) * sh; y += Math.cos(t * 63 + p.c[0]) * sh; }   // treme antes de quebrar
      else {
        if (!p.broke) { p.broke = true; burst(p.c[0], p.c[1], t, p.col); }
        x += p.vx * tau; y += p.vy * tau + 0.5 * crash.g * tau * tau; rot = p.w * tau; fl = Math.cos(p.fs * tau);
      }
      if (y > L0.H + 300) continue;
      alive++;
      const back = fl < 0, ax = Math.max(0.06, Math.abs(fl));
      ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(ax, 1);
      if (p.ex || p.ey) { ctx.beginPath(); p.pts.forEach((q, i) => (i ? ctx.lineTo(q[0] + p.ex, q[1] + p.ey) : ctx.moveTo(q[0] + p.ex, q[1] + p.ey))); ctx.closePath(); ctx.fillStyle = p.side; ctx.fill(); }   // o volume (lateral)
      ctx.beginPath(); p.pts.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.closePath();
      ctx.fillStyle = back ? p.side : p.col; ctx.fill();
      if (!p.bar) { ctx.lineWidth = Math.max(1, L0.H * 0.0016); ctx.strokeStyle = p.line; ctx.stroke(); }
      if (tau >= 0 && tau < 0.07) { ctx.globalAlpha = 1 - tau / 0.07; ctx.fillStyle = '#fffbe8'; ctx.fill(); }   // o estalo da quebra
      ctx.restore();
    }
    if (!alive) crash = null;
  }
  // poeira de tinta no estalo de cada pedaço
  function burst(x, y, t, col) {
    for (let i = 0; i < 2; i++) {
      const p = PT.find((q) => !q.on); if (!p) return;
      const a = R() * TAU, sp = 60 + R() * 140;
      p.on = true; p.born = t; p.life = 0.5 + R() * 0.5; p.kind = 0; p.mode = 0; p.x = x; p.y = y; p.vx = Math.cos(a) * sp; p.vy = Math.sin(a) * sp - 60; p.s = 2 + R() * 3; p.vib = 0; p.c = (R() * 4) | 0; p.rot = 0; p.ph = 0;
    }
  }
  // FORTALEZA (perc), em bloco 3D boiando na onda: cada letra entra carimbada; pronta, cada perc faz uma pular
  function drawFortaleza(ctx, P, t) {
    let w100 = 0; for (const ch of FORT) w100 += letterW(ctx, ch, 100);
    const target = L0.pw * (L0.port ? 0.86 : 0.56), size = Math.floor(Math.min(L0.ph * 0.26, target / (w100 / 100 * 1.1)));
    const x0 = L0.px + L0.pw * 0.05, yb = L0.py + L0.ph * 0.9, A = L0.ph * 0.05 * waveA, kk = 1.6, dk = dark(P);
    const face = [P.yel, P.cream, P.p2, P.grn, null][fortCol];
    ctx.font = `${size}px ${TITLE}`; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.lineJoin = 'round';
    let x = x0;
    for (let i = 0; i < 9; i++) {
      const cw = letterW(ctx, FORT[i], size) * 1.1, cx = x + cw / 2; x += cw;
      const r = rankF[i], e = shown(FO, r, t, 0.05); if (e <= 0) continue;
      const u = (cx - x0) / target, ph2 = u * kk * TAU * 0.5 - wavePh, y = yb + wf(ph2) * A, dydx = (wf(ph2 + 0.05) - wf(ph2 - 0.05)) / 0.1 * A * (kk * Math.PI) / target;
      // o pulo (SHAPE): sobe, amassa, gira, inclina, afunda — seco, com rebote do CONTOUR
      const hp = (t - hopT[i]) / hopDur, on = hp >= 0 && hp < 1, pk = on ? Math.sin(Math.PI * Math.min(1, hp * 1.6)) * (1 - hp) * 1.6 * (1 + hopEl * Math.cos(hp * Math.PI * 4) * 0.5) : 0;
      let dy = 0, sx2 = 1, sy2 = 1, rot = 0, yawX = 0;
      if (hopShape === 0) dy = -pk * size * 0.35; else if (hopShape === 1) { sy2 = 1 - 0.35 * pk; sx2 = 1 + 0.25 * pk; } else if (hopShape === 2) yawX = on ? TAU * smooth(hp) : 0; else if (hopShape === 3) rot = pk * 0.4 * (i % 2 ? 1 : -1); else dy = pk * size * 0.25;
      const stamp = isOut(FO, r) ? 1 : 1 + 0.3 * (1 - smooth((t - FO.inT[r]) / 0.06));   // carimbada: chega grande e assenta
      const yaw = clamp(Math.atan(dydx) * 1.3, -1.4, 1.4) + yawX, cyw = Math.max(0.06, Math.abs(Math.cos(yaw)));
      const dep = size * 0.085 * persp, ox = (E3.x + Math.sin(yaw) * 1.1) * dep / Math.max(0.25, cyw), oy = E3.y * dep, nL = clamp(Math.round(Math.hypot(ox * cyw, oy) / 1.6), 2, 9);
      ctx.save(); ctx.globalAlpha = e; ctx.translate(cx, y + dy); ctx.rotate(Math.atan(dydx) * 0.8 + rot + (fortSk > 0.05 ? (i % 2 ? 1 : -1) * fortSk * 0.18 : 0)); ctx.scale(cyw * sx2 * stamp, sy2 * stamp);
      if (fortSk > 0.05) ctx.transform(1, 0, -fortSk * 0.3 * (i % 3 - 1), 1, 0, 0);
      ctx.fillStyle = dk; for (let k = nL; k >= 1; k--) ctx.fillText(FORT[i], ox * k / nL, oy * k / nL);
      ctx.lineWidth = size * 0.06; ctx.strokeStyle = dk; ctx.strokeText(FORT[i], 0, 0);
      if (face) { ctx.fillStyle = face; ctx.fillText(FORT[i], 0, 0); } else { ctx.fillStyle = P.bg; ctx.fillText(FORT[i], 0, 0); ctx.lineWidth = size * 0.03; ctx.strokeText(FORT[i], 0, 0); }
      ctx.restore();
    }
  }
  function drawDust(ctx, P, t, dt, vis) {
    const grav = 30 * (1 + (vis.gravity || 0)), cols = [P.ink, P.yel, P.cream, P.blu];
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
    if (pi !== palShown) { palFrom = { ...curPal }; palMixT = t; palShown = pi; }
    const k = clamp((t - palMixT) / palDur, 0, 1), T = PALS[pi];
    if (k >= 1) { curPal = T; return T; }
    const o = { name: T.name }; for (const key of PKEYS) o[key] = mixHex(palFrom[key], T[key], k); curPal = o; return o;
  }
  // o fundo: a cor nova entra por cima da velha, na forma que o SHAPE da caixa mandou
  function drawBackground(ctx, W, H, t, bg) {
    if (!tr) { ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H); return; }
    const k = clamp((t - tr.t0) / tr.dur, 0, 1);
    if (k >= 1) { tr = null; ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H); return; }
    ctx.fillStyle = tr.from; ctx.fillRect(0, 0, W, H);
    const e = 1 - Math.pow(1 - k, 3), wv = tr.soft, o = tr.org, sd = tr.seed;   // sai rápido e freia no fim
    if (tr.dist > 0.05 && tr.shape < 3) {   // DISTORTION: a placa da 2ª tinta sai do registro, um pouco à frente
      const m = tr.dist * Math.min(W, H) * 0.035 * persp * (1 - e * 0.5);
      ctx.save(); ctx.translate(Math.cos(sd) * m, Math.sin(sd) * m); ctx.globalAlpha = 0.85; shapeFill(ctx, W, H, tr.p2, Math.min(1, e * 1.08), wv, o, sd); ctx.restore();
    }
    shapeFill(ctx, W, H, tr.to, e, wv, o, sd);
  }
  function shapeFill(ctx, W, H, col, e, wv, o, sd) {
    ctx.fillStyle = col;
    if (tr.shape === 0) {   // uma mancha de tinta que se espalha (SWEEP: de onde) com a borda ondulada (CONTOUR)
      const pts = [[0.5, 0.5], [0, 0.5], [1, 0.5], [0.5, 0], [tr.cx, tr.cy]][o], cx = pts[0] * W, cy = pts[1] * H, rmax = Math.hypot(Math.max(cx, W - cx), Math.max(cy, H - cy)) * 1.15, r = rmax * e;
      ctx.beginPath();
      for (let i = 0; i <= 48; i++) { const a = i / 48 * TAU, rr = r * (1 + (0.03 + 0.16 * wv) * Math.sin(a * 5 + sd) + 0.05 * wv * Math.sin(a * 11 + sd * 2)); ctx.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); }
      ctx.closePath(); ctx.fill();
    } else if (tr.shape === 1) {   // uma faixa que passa (SWEEP: direção), frente ondulada
      const horiz = o === 0 || o === 1 || o === 4, Lx = horiz ? W : H, Ly = horiz ? H : W, amp = Lx * (0.01 + 0.06 * wv);
      ctx.beginPath();
      const pos = (u) => { const w2 = amp * Math.sin(u * TAU * 2 + sd); if (o === 4) return [Lx / 2 - (Lx / 2 + amp) * e - w2, Lx / 2 + (Lx / 2 + amp) * e + w2]; const f = (Lx + 2 * amp) * e - amp + w2; return o === 1 || o === 3 ? [Lx - f, Lx] : [0, f]; };
      const N = 24, A2 = [], B2 = [];
      for (let i = 0; i <= N; i++) { const u = i / N, [p0, p1] = pos(u); A2.push([p0, u * Ly]); B2.push([p1, u * Ly]); }
      const P2 = (p) => (horiz ? p : [p[1], p[0]]);
      A2.forEach((p, i) => { const q = P2(p); if (i) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); });
      for (let i = B2.length - 1; i >= 0; i--) { const q = P2(B2[i]); ctx.lineTo(q[0], q[1]); }
      ctx.closePath(); ctx.fill();
    } else if (tr.shape === 2) {   // persiana: faixas que abrem uma depois da outra (SWEEP: em pé, deitada…)
      const n = 9, vert = o !== 1 && o !== 3, Lx = vert ? W : H, Ly = vert ? H : W, bw = Lx / n;
      for (let i = 0; i < n; i++) {
        const ii = o === 2 || o === 3 ? n - 1 - i : i, d = o === 4 ? ((i * 7 + sd) % n) / n : ii / n, q = clamp((e * (1 + 0.6 + wv * 0.6) - d * (0.6 + wv * 0.6)), 0, 1);
        if (q <= 0) continue;
        const w2 = bw * q;
        if (vert) ctx.fillRect(i * bw + (bw - w2) / 2, 0, w2, Ly); else ctx.fillRect(0, i * bw + (bw - w2) / 2, Ly, w2);
      }
    } else if (tr.shape === 3) {   // ladrilhos que viram em 3D, um depois do outro (SWEEP: a ordem); o verso é a cor nova
      const cols = Math.round(8 - wv * 4), tw = W / cols, rows = Math.max(2, Math.round(H / tw)), th2 = H / rows, shade = mixHex(tr.from, '#1c1a15', 0.35);
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
        const u = i / (cols - 1 || 1), v = j / (rows - 1 || 1), d = o === 0 ? u : o === 1 ? 1 - u : o === 2 ? Math.hypot(u - 0.5, v - 0.5) * 1.4 : o === 3 ? v : ((i * 13 + j * 7 + sd) % 17) / 17;
        const q = clamp(e * 1.7 - d * 0.7, 0, 1), c2 = Math.abs(Math.cos(q * Math.PI));
        if (q <= 0) continue;
        const x = i * tw, y = j * th2;
        ctx.fillStyle = shade; ctx.fillRect(x, y, tw + 0.5, th2 + 0.5);
        ctx.fillStyle = q < 0.5 ? tr.from : col; const w2 = tw * Math.max(0.02, c2);
        ctx.fillRect(x + (tw - w2) / 2, y + th2 * 0.06 * (1 - c2), w2 + 0.5, th2 * (1 - 0.12 * (1 - c2)) + 0.5);
      }
    } else if (e > 0.5) ctx.fillRect(0, 0, W, H);   // corte seco (na metade do tempo)
  }

  const S = createStage(canvas, (dt, t) => {
    const ctx = S.ctx, vis = VIS();
    if (L0.W !== S.W || L0.H !== S.H) { layout(S.W, S.H); metrics.clear(); }
    leaving(t);
    // o acorde fica apertado enquanto o trig segura
    const fm = FM(); if (fm && fm.trackOfRole) { const ti = fm.trackOfRole('chord'), T = ti >= 0 && fm.tracks ? fm.tracks[ti] : null; if (T && T.gateOpen && t - lastChordT < 30) for (let i = 0; i < NK; i++) { if (pressEnd[i] > t - 0.05 && press[i] >= lastChordT) pressEnd[i] = Math.max(pressEnd[i], t + 0.05); if (pressBEnd[i] > t - 0.05 && pressB[i] >= lastChordT) pressBEnd[i] = Math.max(pressBEnd[i], t + 0.05); } }
    waveA += (waveAT - waveA) * ex(14, dt); waveAT += (1 - waveAT) * ex(waveK, dt); wavePh += (wavePhT - wavePh) * ex(16, dt); waveTrem *= Math.exp(-dt * 3);
    orb *= Math.exp(-dt * waveK * 0.4); orbAng += (orbAngT - orbAng) * ex(16, dt); btrem *= Math.exp(-dt * 3); misreg *= Math.exp(-dt * 9);
    for (let i = shocks.length - 1; i >= 0; i--) if (t - shocks[i].t0 > shocks[i].life + 0.2) shocks.splice(i, 1);
    // a câmera vai pro ângulo do kick, rápido (LFO de giro e de perspectiva empurram)
    camYaw += (camYawT + (vis.rot || 0) * 0.4 - camYaw) * ex(22, dt); camPitch += (camPitchT + (vis.persp || 0) * 0.3 - camPitch) * ex(22, dt);
    E3.x = 0.45 + Math.sin(camYaw) * 0.75; E3.y = 0.55 + Math.sin(camPitch) * 0.5;
    kbTurn += (kbTurnT - kbTurn) * ex(18, dt);
    if (vis.frag > 0.05 && R() < vis.frag * dt * 6) dust(0.2 * vis.frag, { ...NEU }, t);   // LFO: poeira entre as notas
    const pi = vis.hue > 0.2 ? (pal + 1 + Math.round(vis.hue * 2)) % PALS.length : vis.hue < -0.2 ? (pal + 3) % PALS.length : pal, P = paletteNow(t, pi);
    drawBackground(ctx, S.W, S.H, t, P.bg);
    ctx.save();
    if (vis.pos || vis.rot || vis.scale) { ctx.translate(S.W / 2 + vis.pos * S.W * 0.03, S.H / 2); ctx.rotate(vis.rot * 0.05); ctx.scale(1 + vis.scale * 0.08, 1 + vis.scale * 0.08); ctx.translate(-S.W / 2, -S.H / 2); }
    drawPanel(ctx, P, t, S, vis);
    drawFortaleza(ctx, P, t);
    drawTitle(ctx, P, t, vis);
    drawDust(ctx, P, t, dt, vis);
    drawBadge(ctx, P, t, dt);
    if (crash) drawCrash(ctx, t);
    ctx.restore();
    // sem MIDI Clock (não chega o STOP): silêncio total de 2,5 s com o teclado na tela também é o fim
    if (!crash && !crashPending && keysOnScreen()) { const fm = FM(), T = fm && fm.transportState ? fm.transportState() : null; if (!(T && now() - T.lastT < 2) && Object.values(last).every((x) => t - x > 2.5)) shatterNow(); }
    // o granulado da risografia (vem com o hi-hat)
    const ga = grainL * 0.9 + Math.min(0.1, (vis.frag || 0) * 0.3);
    if (ga > 0.01) { ctx.fillStyle = grainPat || (grainPat = ctx.createPattern(grain, 'repeat')); ctx.globalAlpha = Math.min(1, ga); ctx.fillRect(0, 0, S.W, S.H); ctx.globalAlpha = 1; }
  });
  reset();

  const state = () => {
    const parts = PT.reduce((n, p) => n + (p.on ? 1 : 0), 0), keys = kOn.reduce((a, b) => a + b, 0);
    return { ...counts, name: TT.n ? nameOf(nameI) : '', names: names.slice(), harm, palette: PALS[pal].name, style: tStyle, deform: dType, chord: chordName, chordNotes: chordNotes.slice(), step: stepInBar(),
      built: { nome: TT.n, fortaleza: FO.n, linhas: LI.n, teclas: keys, moldura: FR.n, recortes: SG.n, granulado: +grainL.toFixed(2), anos: BA.n },
      wave: +waveA.toFixed(2), orb: +orb.toFixed(2), particles: parts, hop: hopShape, transition: tr ? tr.shape : -1, message: lineup, fonts: fontsOK, intensity, persp,
      objects: parts + TT.n + FO.n + LI.n + keys + FR.n + BA.n + SG.n, quality: +S.quality.toFixed(2) };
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
