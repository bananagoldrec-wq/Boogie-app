/* SESSÃO 6 — FESTA LÁ EM CIMA · 5 DE DEZEMBRO · FORTALEZA: o cartaz que se monta com a música.

   Referência: o cartaz dos 5 anos da Festa Lá em Cima (fora da estética Bauhaus das outras sessões):
   risografia — fundo laranja, tinta quase preta, creme, amarelo, verde, azul-violeta, granulado.

   COMEÇA SÓ COM O FUNDO. Cada som traz a sua parte; um som calado uns 4 compassos leva a parte dele
   embora (de trás pra frente), e ela volta quando o som volta. Tudo flui, como tinta no papel, e tem
   volume 3D: uma câmera balança devagar e as letras, as teclas e as ondas acompanham.
   - CHORD  O TECLADO, e ele mostra o acorde que está tocando, nota por nota: a nota do trig + o tipo de
            acorde do SHAPE (os 38 do Cycles: uníssono, menor, maior, sus, 7ª, 9ª… quartas, quintas) +
            o PITCH da pista. O teclado nasce do nada: o primeiro acorde traz só as teclas dele, e cada
            acorde seguinte abre o teclado em volta das notas, até ele ficar inteiro (o amarelo, depois o
            creme); a moldura e o papel vêm junto. As teclas do acorde afundam e acendem; o teclado gira
            um pouco em 3D a cada acorde. COLOR cor das teclas tocadas · SHAPE o tipo de acorde · SWEEP
            de onde a tecla entra · CONTOUR maciez · DISTORTION teclas tortas · DECAY quanto o acorde fica
            apertado (e enquanto o trig segura)
   - KICK   AS LETRAS: FESTA LÁ EM CIMA se forma, uma letra por batida (entram virando de lado, com
            volume). Montado, o kick faz uma onda passar pelas letras. COLOR o jeito da letra (chapada,
            contorno, impressão dupla, listrada, pontilhada) · SHAPE o gesto (cresce, estica, inclina,
            onda, escorre) · SWEEP a ordem em que as letras nascem e de onde vem a onda · CONTOUR
            balanço · DISTORTION letras fatiadas · DECAY quanto dura
   - SNARE  AS CORES: cada caixa troca a tinta do cartaz. A cor nova entra como tinta: SHAPE a forma
            (mancha que se espalha, faixa, persiana, ladrilhos que viram em 3D, dissolve) · COLOR qual
            paleta (a próxima, as claras, as escuras, inverte, sorteio) · SWEEP de onde a tinta vem ·
            CONTOUR borda ondulada · DISTORTION desregistro das placas · DECAY velocidade da troca
   - METAL  A MÁQUINA DE ESCREVER: cada hi-hat bate uma letra — FORTALEZA (boiando na onda) e depois
            5 DE DEZEMBRO e a mensagem (campo no rodapé); o granulado da risografia e uma poeira de
            tinta saindo da letra batida. COLOR (ponto, quadrado, triângulo, agulha, cruz) · SHAPE porte ·
            SWEEP (abre, sobe, de lado, espiral, vem pra frente) · CONTOUR vibração · DISTORTION
            dispersão e letras desalinhadas · DECAY vida
   - PERC   FESTA LÁ EM CIMA VIRA BENO, letra por letra (cada batida troca uma letra de BENO no lugar
            do pedaço da frase embaixo dela); com BENO pronto, cada perc dá uma volta numa letra. Quando a
            percussão sai (uns 2 compassos sem ela), volta FESTA LÁ EM CIMA, letra por letra.
            COLOR a tinta do BENO · SHAPE como a letra troca (gira, placa que vira, encolhe, desliza, cai)
            · SWEEP a ordem (da esquerda, da direita, do meio, das pontas, sorteio) · CONTOUR balanço ·
            DISTORTION inclinação · DECAY velocidade
   - TONE   as linhas onduladas em relevo (chão verde, teto azul), uma por nota; com 8, o "05 anos"
            entra letra por letra, girando como moeda, e orbita. COLOR sentido · SHAPE forma da onda ·
            SWEEP de onde a linha se desenha (e a órbita) · CONTOUR maciez · DISTORTION tremor · DECAY
   Delay/reverb: as mesmas coisas, mais fracas (não montam nada). LFO: posição, giro, escala,
   inclinação, ondas, cor, gravidade, teclas, espaçamento, granulado.

   API: hit · reset · destroy · state · clock · setText/getText/nextText ('auto' | 'beno' | 'festa') ·
        setHoldBars · setIntensity (0–2) · setPerspective (0.5–2.5: profundidade) · setBpm ·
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
const NG = 11, NB = 14, NL = 2 * Math.max(NG, NB), NY = 20, NC = 15, NK = NY + NC, FORT = 'FORTALEZA', ANOS = '05 anos', NT = 13, ZN = 4;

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
const NOTE = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
const WHITE_OF = [0, -1, 1, -1, 2, 3, -1, 4, -1, 5, -1, 6], BLACK_OF = [-1, 1, -1, 2, -1, -1, 4, -1, 5, -1, 6, -1];   // semitom → tecla na oitava

// uma parte que se monta: n unidades visíveis, quando cada uma entrou e quando saiu
function units(max) { return { n: 0, max, inT: new Float32Array(max).fill(-9), outT: new Float32Array(max).fill(-9) }; }
const add = (U, t) => { if (U.n >= U.max) return false; U.inT[U.n] = t; U.n++; return true; };
const remove = (U, t) => { if (U.n <= 0) return false; U.n--; U.outT[U.n] = t; return true; };
// quanto da unidade i aparece agora (entrada: 0 → 1 em dur; saída: 1 → 0 em 0,6 s), já suavizado
const shown = (U, i, t, dur = 0.9) => smooth(i < U.n ? (t - U.inT[i]) / dur : 1 - (t - U.outT[i]) / 0.6);
const isOut = (U, i) => i >= U.n;
// ordem por SWEEP: da esquerda, da direita, do meio pra fora, das pontas pra dentro, sorteio
function orderOf(n, sw) {
  const a = Array.from({ length: n }, (_, i) => i), c = (n - 1) / 2;
  if (sw === 1) a.reverse(); else if (sw === 2) a.sort((x, y) => Math.abs(x - c) - Math.abs(y - c) || x - y); else if (sw === 3) a.sort((x, y) => Math.abs(y - c) - Math.abs(x - c) || x - y);
  else if (sw === 4) for (let i = n - 1; i > 0; i--) { const j = (R() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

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
  let mode = opts.start === 'festa' ? 'festa' : opts.start === 'beno' ? 'beno' : 'auto', holdBars = 2, msg = opts.message || '5 anos de festa · vem dançar com a gente';
  let intensity = 1, persp = 1, bpm = null, lastClockT = -9, counts;
  // título (kick) e a troca FESTA ↔ BENO (perc)
  let tStyle, dType, shocks, fOrd, fDur, fWob, fSk, zDir, zT, zPrev, zOrd, bn, revT, mStyle, mCol, mDur, mWob, mSk, spinT, spinI;
  // teclado (chord)
  let kOn, kIn, kOut, kStack, growY, growC, press, pressEnd, pressB, pressBEnd, chordName, chordNotes, hlCol, keyFrom, keySoft, keyTiltA, pressLife, lastChordT;
  // cores (snare)
  let pal, curPal, palFrom, palMixT, palDur, palShown, tr, misreg, misregT;
  // ondas e 05 anos (tone), máquina de escrever (metal)
  let waveA, waveAT, waveShape, waveDir, wavePh, waveTrem, waveK, lineFrom, lineSoft, orb, orbMode, orbDir, orbAng, orbK, bx, by, bvx, bvy, btrem, fortJ, grainL, typeJit;
  let TT, LI, FR, TX, BA, last, leaveT;
  // a câmera 3D: balança devagar; E3 = pra onde vai a profundidade na tela (o volume das letras e das teclas)
  let camYaw = 0, camPitch = 0, kbTurn = 0, kbTurnT = 0;
  const E3 = { x: 0.45, y: 0.55 };
  const PT = Array.from({ length: 120 }, () => ({ on: false }));

  function reset() {
    counts = { kicks: 0, basses: 0, hats: 0, snares: 0, percs: 0, chords: 0, echoes: 0, flips: 0, notes: 0, colors: 0 };
    tStyle = 0; dType = 0; shocks = []; fOrd = orderOf(NT, 0); fDur = 0.9; fWob = 0; fSk = 0;
    const b0 = mode === 'beno' ? 1 : 0;
    zDir = new Int8Array(ZN).fill(b0); zT = new Float32Array(ZN).fill(-9); zPrev = new Float32Array(ZN).fill(b0); zOrd = orderOf(ZN, 0); bn = b0 ? ZN : 0; revT = -9;
    mStyle = 0; mCol = 0; mDur = 0.8; mWob = 0; mSk = 0; spinT = new Float32Array(ZN).fill(-9); spinI = -1;
    kOn = new Uint8Array(NK); kIn = new Float32Array(NK).fill(-9); kOut = new Float32Array(NK).fill(-9); kStack = []; growY = 0; growC = 0;
    press = new Float32Array(NK).fill(-9); pressEnd = new Float32Array(NK).fill(-9); pressB = new Float32Array(NK).fill(-9); pressBEnd = new Float32Array(NK).fill(-9);
    chordName = ''; chordNotes = []; hlCol = 0; keyFrom = 0; keySoft = 0; keyTiltA = new Float32Array(NK); pressLife = 1.2; lastChordT = -99;
    pal = 0; curPal = PALS[0]; palFrom = PALS[0]; palMixT = -9; palDur = 1; palShown = 0; tr = null; misreg = 0; misregT = 0;
    waveA = 1; waveAT = 1; waveShape = 0; waveDir = 1; wavePh = 0; waveTrem = 0; waveK = 1; lineFrom = 0; lineSoft = 0; orb = 0; orbMode = 0; orbDir = 1; orbAng = 0; orbK = 6; bx = 0; by = 0; bvx = 0; bvy = 0; btrem = 0;
    fortJ = new Float32Array(9).fill(-9); grainL = 0; typeJit = 0; kbTurn = 0; kbTurnT = 0;
    TT = units(NT); LI = units(NL); FR = units(5); TX = { n: 0, at: [], out: [], jr: [], jy: [] }; BA = units(6);
    last = { kick: -99, bass: -99, chord: -99, snare: -99, hat: -99, perc: -99 }; leaveT = { kick: 0, bass: 0, chord: 0, snare: 0, hat: 0, perc: 0 };
    for (const p of PT) p.on = false;
  }

  // ---------- tempo da música ----------
  const beatLen = () => 60 / (bpm || (FM() && FM().bpm()) || 120);
  function clock(m) { if (m && (m.kind === 'beat' || m.kind === 'transport')) lastClockT = now(); }
  const textAll = () => FORT + '\n5 DE DEZEMBRO\n' + msg.toUpperCase();

  // ---------- FESTA ↔ BENO: cada letra de BENO é uma zona do título; a zona troca e volta ----------
  const zoneP = (z, t) => zPrev[z] + (zDir[z] - zPrev[z]) * smooth((t - zT[z]) / mDur);
  function setZone(z, d, t) { if (zDir[z] === d) return; zPrev[z] = clamp(zoneP(z, Math.min(t, now())), 0, 1); zDir[z] = d; zT[z] = t; counts.flips++; }
  function allZones(d) { const t = now(); zOrd = orderOf(ZN, 0); for (let i = 0; i < ZN; i++) setZone(zOrd[i], d, t + i * 0.18); bn = d ? ZN : 0; }

  // ---------- o acorde no teclado ----------
  // tecla branca global (0..NY-1 amarelo, NY.. creme) e preta (pela branca da direita) de cada nota
  function keysOf(notes, base, off, nW) {
    const out = [];
    for (const m of notes) {
      let rel = m - base; while (rel < 0) rel += 12;
      let o = Math.floor(rel / 12), s = rel % 12, w = WHITE_OF[s], b = BLACK_OF[s];
      let i = o * 7 + (w >= 0 ? w : b);
      while (i >= nW) { o--; i -= 7; }
      if (i < 0) continue;
      out.push(w >= 0 ? { w: off + i } : { b: off + i, w: off + i - 1, w2: off + i });
    }
    return out;
  }
  function reveal(ids, t, around, radius, off, nW) {   // abre o teclado em volta das notas
    let k = 0;
    for (const c of ids) for (const w0 of [c.w, c.w2]) {
      if (w0 == null) continue;
      for (let d = -radius; d <= radius; d++) {
        const id = w0 + d; if (id < off || id >= off + nW || kOn[id]) continue;
        kOn[id] = 1; kIn[id] = t + Math.abs(d) * 0.07 + (k++ % 3) * 0.02; kStack.push(id);
        keyTiltA[id] = (R() - 0.5) * around * 0.4;
      }
    }
  }
  const onCount = (off, n) => { let c = 0; for (let i = off; i < off + n; i++) c += kOn[i]; return c; };
  function frameTarget() { const y = onCount(0, NY); return y >= NY ? 5 : clamp(Math.floor((y / NY - 0.5) * 8), 0, 4); }   // a moldura começa com o teclado na metade
  function syncFrame(t) { const tg = frameTarget(); while (FR.n < tg) add(FR, t + FR.n * 0.15); while (FR.n > tg) remove(FR, t); }

  // ---------- instrumentos ----------
  function kick(v, c) {
    const t = now(); counts.kicks++; last.kick = t;
    tStyle = st5(c.color); dType = st5(c.shape);
    if (TT.n === 0) fOrd = orderOf(NT, st5(c.sweep));                          // a ordem em que as letras nascem
    fDur = ANC(c.decay, [0.35, 0.6, 0.9, 1.4, 2.2]); fWob = c.contour; fSk = c.dist;
    if (TT.n < NT) add(TT, t);                                                  // uma letra por batida
    else { shocks.push({ t0: t, v: (0.5 + 0.5 * v) * intensity, dir: st5(c.sweep), el: c.contour, life: ANC(c.decay, [0.25, 0.45, 0.8, 1.4, 2.4]), frag: c.dist }); if (shocks.length > 6) shocks.shift(); }
    fortJ[counts.kicks % 9] = t;
  }
  function chord(v, c) {
    const t = now(); counts.chords++; last.chord = t; lastChordT = t;
    // o tipo de acorde vem do valor exato do SHAPE (0–127 em 38 faixas) e o PITCH da pista transpõe (64 = 0, ±24 semitons)
    const shRaw = Number.isFinite(c.rawShape) ? c.rawShape : Math.round(clamp(c.shape, 0, 1) * 127), ci = clamp(Math.floor(shRaw * CHORDS.length / 128), 0, CHORDS.length - 1);
    const semis = Number.isFinite(c.rawPitch) ? clamp(Math.round(c.rawPitch) - 64, -24, 24) : Math.round((c.pitch || 0) * 24), root = (Number.isFinite(c.note) ? c.note : 60) + semis;
    chordName = NOTE[((root % 12) + 12) % 12] + ' ' + CHORDS[ci][0]; chordNotes = CHORDS[ci][1].map((s) => root + s);
    hlCol = st5(c.color); keyFrom = st5(c.sweep); keySoft = c.contour; pressLife = ANC(c.decay, [0.3, 0.6, 1.2, 2.2, 4]);
    // teclado fixo: cada nota é sempre a mesma tecla (amarelo do dó 3 ao lá 5; creme do dó 4 ao dó 6); fora disso, dobra de oitava
    const kY = keysOf(chordNotes, 48, 0, NY), kC = keysOf(chordNotes, 60, NY, NC);
    // o teclado nasce do acorde: primeiro só as teclas dele, depois se abre em volta, acorde a acorde
    if (onCount(0, NY) < NY) { reveal(kY, t, c.dist, growY, 0, NY); growY++; }
    else if (onCount(NY, NC) < NC) { reveal(kC, t, c.dist, growC, NY, NC); growC++; }
    syncFrame(t);
    // aperta o acorde (e solta o anterior)
    for (let i = 0; i < NK; i++) { if (pressEnd[i] > t) pressEnd[i] = t; if (pressBEnd[i] > t) pressBEnd[i] = t; }
    for (const k of [...kY, ...(onCount(NY, NC) ? kC : [])]) {
      if (k.b != null) { pressB[k.b] = t; pressBEnd[k.b] = t + pressLife; } else { press[k.w] = t; pressEnd[k.w] = t + pressLife; }
    }
    counts.notes += chordNotes.length;
    kbTurnT = (counts.chords % 2 ? 1 : -1) * (0.25 + 0.25 * v) * persp;   // o teclado gira um pouco em 3D a cada acorde
  }
  // a cor nova entra como tinta (SHAPE: mancha, faixa, persiana, ladrilhos 3D, dissolve)
  function startTrans(to, t, shape, from, soft2, dur) {
    tr = { t0: t, dur, shape, from: curPal.bg, to: PALS[to].bg, p2: PALS[to].p2, org: from, soft: soft2, dist: 0, seed: R() * 1000, cx: 0.2 + R() * 0.6, cy: 0.2 + R() * 0.6 };
    pal = to; palDur = dur; counts.colors++;
  }
  function snare(v, c) {
    const t = now(); counts.snares++; last.snare = t;
    const org = st5(c.color);
    let to = pal;
    if (org === 0) to = (pal + 1) % PALS.length; else if (org === 1) to = LIGHTP.filter((i) => i !== pal)[(R() * 3) | 0]; else if (org === 2) to = DARKP.find((i) => i !== pal) ?? 1; else if (org === 3) to = pal === 5 ? 0 : 5; else to = (pal + 1 + ((R() * (PALS.length - 1)) | 0)) % PALS.length;
    startTrans(to, t, st5(c.shape), st5(c.sweep), c.contour, ANC(c.decay, [0.25, 0.45, 0.8, 1.3, 2.2])); tr.dist = c.dist;
    misreg = Math.max(misreg, (1.5 + c.dist * 12) * persp * (0.6 + 0.4 * v)); misregT = R() * TAU;
  }
  function hat(v, c) {
    const t = now(); counts.hats++; last.hat = t;
    grainL = Math.min(1, grainL + 0.06); typeJit = c.dist;
    if (TX.n < textAll().length) { const i = TX.n; TX.at[i] = t; TX.jr[i] = (R() - 0.5) * (0.04 + c.dist * 0.25); TX.jy[i] = (R() - 0.5) * (0.03 + c.dist * 0.2); TX.n++; }   // a máquina de escrever: uma letra por batida
    dust(v, c, t);
  }
  // poeira de tinta (sai da letra batida)
  function dust(v, c, t) {
    const n = Math.round((1 + 5 * v) * (0.5 + 0.5 * intensity)), kind = st5(c.color), mode5 = st5(c.sweep), life = ANC(c.decay, [0.6, 1, 1.6, 2.6, 4]);
    for (let i = 0; i < n; i++) {
      const p = PT.find((q) => !q.on); if (!p) break;
      const src = TX.n ? { x: cursor[0], y: cursor[1], h: cursor[2] } : letters.length ? letters[(R() * letters.length) | 0] : { x: L0.W / 2, y: L0.H / 2, h: 24 };
      p.on = true; p.born = t; p.life = life * (0.7 + R() * 0.6); p.kind = kind; p.mode = mode5; p.x = src.x + (R() - 0.5) * src.h * 0.6; p.y = src.y - src.h * (0.2 + R() * 0.6);
      const a = R() * TAU, sp = (14 + R() * 40) * (1 + c.dist * 1.5);
      p.vx = Math.cos(a) * sp; p.vy = Math.sin(a) * sp; if (mode5 === 1) { p.vx *= 0.3; p.vy = -Math.abs(p.vy) - 18; } else if (mode5 === 2) { p.vx = (R() < 0.5 ? -1 : 1) * (30 + R() * 50); p.vy *= 0.2; } else if (mode5 === 3) { p.ox = p.x; p.oy = p.y; p.ang = a; p.rad = 3; }
      p.s = (1.8 + R() * 2.8) * (1 + c.shape * 1.4); p.vib = c.contour; p.c = (kind + ((R() * 2) | 0)) % 4; p.rot = R() * TAU; p.ph = R() * TAU;
    }
  }
  function perc(v, c) {
    const t = now(); counts.percs++; last.perc = t;
    mStyle = st5(c.shape); mCol = st5(c.color); mDur = ANC(c.decay, [0.3, 0.5, 0.8, 1.3, 2]); mWob = c.contour; mSk = c.dist;
    if (mode === 'auto' && bn < ZN) { if (bn === 0) zOrd = orderOf(ZN, st5(c.sweep)); setZone(zOrd[bn], 1, t); bn++; return; }   // FESTA → BENO, letra por letra
    spinI = (spinI + 1) % ZN; spinT[spinI] = t;                                   // BENO pronto: uma letra dá uma volta
  }
  function bass(v, c) {
    const t = now(); counts.basses++; last.bass = t;
    lineFrom = st5(c.sweep); lineSoft = c.contour;
    add(LI, t);                                                                 // uma linha por nota
    if (LI.n >= 8) add(BA, t);                                                  // com as ondas formadas, o "05 anos"
    waveAT = Math.min(2.6, waveAT + (0.4 + 0.6 * v) * intensity); waveShape = st5(c.shape); waveDir = c.color > 0.5 ? -1 : 1;
    waveK = ANC(c.decay, [2.4, 1.4, 0.8, 0.45, 0.25]); waveTrem = Math.max(waveTrem, c.dist);
    orb = Math.min(1.6, orb + (0.4 + 0.6 * v) * intensity); orbMode = st5(c.sweep); orbDir = waveDir; orbK = ANC(c.contour, [7, 5, 3.5, 2.4, 1.6]); btrem = Math.max(btrem, c.dist);
  }
  function echo(type, v, c) {   // réplicas de delay/reverb: mexem, não montam
    counts.echoes++; const t = now();
    if (type === 'kick') { if (TT.n) { shocks.push({ t0: t, v: v * 0.35 * intensity, dir: st5(c.sweep), el: c.contour, life: 0.4, frag: 0 }); if (shocks.length > 6) shocks.shift(); } }
    else if (type === 'bass') { waveAT = Math.min(2.6, waveAT + 0.15 * v); orb = Math.min(1.6, orb + 0.12 * v); }
    else if (type === 'snare') misreg = Math.max(misreg, 3 * persp);
    else if (type === 'chord') kbTurnT += (R() - 0.5) * 0.2;
    else if (type === 'hat') grainL = Math.min(1, grainL + 0.02);
    else if (type === 'perc' && bn === ZN) { spinI = (spinI + 1) % ZN; spinT[spinI] = t - mDur * 0.6; }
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
    go('bass', () => { if (!remove(BA, t)) remove(LI, t); });
    go('chord', () => { for (let i = 0; i < 2 && kStack.length; i++) { const id = kStack.pop(); kOn[id] = 0; kOut[id] = t; } if (!kStack.length) { growY = 0; growC = 0; } syncFrame(t); });
    go('snare', () => { if (pal !== 0 && !tr) startTrans(0, t, 4, 0, 0, 1.6); });   // a caixa saiu: volta a tinta do cartaz
    go('hat', () => { for (let i = 0; i < 2 && TX.n > 0; i++) { TX.n--; TX.out[TX.n] = t; } grainL = Math.max(0, grainL - 0.04); });
    // a percussão saiu (uns 2 compassos sem ela): BENO volta a ser FESTA LÁ EM CIMA, letra por letra
    if (mode === 'auto' && bn > 0 && t - last.perc > holdBars * 4 * beatLen() && t - revT > beatLen()) { revT = t; bn--; setZone(zOrd[bn], 0, t); }
  }

  // ---------- desenho ----------
  const L0 = { W: 1, H: 1, tx: 0, ty: 0, tw: 1, th: 1, px: 0, py: 0, pw: 1, ph: 1, bx: 0, by: 0, bw: 1, bh: 1, port: false };
  const letters = [], BL4 = [], zoneOfL = new Int8Array(32), PZ = new Float32Array(ZN);
  const cursor = [0, 0, 24];
  const metrics = new Map();
  function letterW(ctx, ch, size, font = TITLE) { const k = ch + '|' + size + '|' + (font === TITLE ? 0 : 1); let w = metrics.get(k); if (w == null) { ctx.font = `${size}px ${font}`; w = ctx.measureText(ch).width; metrics.set(k, w); } return w; }
  function layout(W, H) {
    const port = H > W * 1.05, m = Math.min(W, H) * 0.04;
    L0.W = W; L0.H = H; L0.port = port;
    L0.tx = m; L0.ty = m; L0.tw = W - 2 * m; L0.th = H * (port ? 0.19 : 0.18);
    L0.px = m; L0.py = L0.ty + L0.th + H * 0.04; L0.pw = W - 2 * m; L0.ph = H * (port ? 0.5 : 0.53);
    L0.bx = m; L0.by = L0.py + L0.ph + H * 0.03; L0.bw = W - 2 * m; L0.bh = H - m - L0.by;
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
  // a troca FESTA ↔ BENO (SHAPE do perc): como a letra sai (inn = false) ou entra (inn = true), o: 0 → 1
  const M = { yaw: 0, pitch: 0, dy: 0, sc: 1, rot: 0, al: 1 };
  function morphX(o, sgn, inn, L) {
    if (o <= 0) return;
    const e = soft(o), s2 = inn ? -1 : 1;
    if (mStyle === 0) M.yaw += e * 1.5 * sgn * s2;                                     // gira
    else if (mStyle === 1) M.pitch += e * 1.5 * s2;                                    // placa que vira
    else if (mStyle === 2) M.sc *= 1 - e;                                              // encolhe / cresce
    else if (mStyle === 3) { M.dy += e * L.h * 0.9 * -s2; M.al *= 1 - e; }             // desliza (sai pra cima, entra por baixo)
    else { M.dy += e * e * L.h * 2.2 * s2; M.rot += e * 0.5 * sgn; M.al *= 1 - e * e; } // cai (sai caindo, entra caindo do alto)
  }
  function withM(ctx, L, fn) {
    if (M.al <= 0.01 || M.sc <= 0.02) return;
    ctx.save(); ctx.globalAlpha *= M.al;
    if (M.dy || M.rot || M.sc !== 1) { const cy = L.y - L.h / 2; ctx.translate(L.x, cy + M.dy); if (M.rot) ctx.rotate(M.rot); if (M.sc !== 1) ctx.scale(M.sc, M.sc); ctx.translate(-L.x, -cy); }
    fn(); ctx.restore();
  }
  const yawOf = (i, t) => Math.sin(t * 0.45 - i * 0.55) * 0.3;
  const rankOf = new Int8Array(NT);
  function drawTitle(ctx, P, t, vis) {
    const sp = 1 + (vis.artic || 0) * 0.15, dep3 = L0.th * 0.07 * persp;
    wordLetters(ctx, 1, letters); wordLetters(ctx, 0, BL4);
    // as letras respiram: cada uma boia devagar, no seu tempo
    const breathe = (L, i) => { L.x = L0.tx + L0.tw / 2 + (L.x - L0.tx - L0.tw / 2) * sp; L.y += Math.sin(t * 0.9 + i * 0.8) * L.h * 0.018; L.rot = Math.sin(t * 0.6 + i * 1.3) * 0.012; L.skew = (vis.geom || 0) * 0.3; };
    letters.forEach(breathe); BL4.forEach((L, z) => breathe(L, z * 3 + 1));
    const n = Math.min(NT, letters.length);
    for (let r = 0; r < NT; r++) rankOf[fOrd[r]] = r;
    for (let i = 0; i < n; i++) { let best = 0, bd = 1e9; for (let z = 0; z < BL4.length; z++) { const d = Math.abs(letters[i].x - BL4[z].x); if (d < bd) { bd = d; best = z; } } zoneOfL[i] = best; }
    for (let z = 0; z < ZN; z++) PZ[z] = clamp(zoneP(z, t), 0, 1);
    const mr = misreg, dkP = dark(P);
    const Pb = mCol === 1 ? { ...P, ink: P.p2 } : mCol === 3 ? { ...P, ink: P.yel } : P, eb = mCol === 1 ? P.ink : mCol === 3 ? dkP : undefined, sb = mCol === 2 ? 1 : mCol === 4 ? 3 : null;
    for (let pass = mr > 0.5 ? 0 : 1; pass < 2; pass++) {
      const Pp = pass === 0 ? { ...P, ink: P.p2 } : P;
      if (pass === 0) { ctx.save(); ctx.translate(Math.cos(misregT) * mr, Math.sin(misregT) * mr); }
      // FESTA LÁ EM CIMA (kick): cada letra entra virando de lado; sai quando a zona dela vira BENO
      for (let i = 0; i < n; i++) {
        const r = rankOf[i], k = shown(TT, r, t, fDur); if (k <= 0) continue;
        const o = clamp(PZ[zoneOfL[i]] * 2 - (i % 3) * 0.12, 0, 1); if (o >= 0.999) continue;
        let a = 0, fr = 0; for (const s of shocks) { const v = shockAt(i, n, t, s); a += v; fr = Math.max(fr, s.frag * Math.abs(v)); }
        const L = letters[i], out = isOut(TT, r), sg = i % 2 ? 1 : -1, ent = 1 - k;
        if (!out) a += ent * 0.9;                                                          // SHAPE: a letra chega fazendo o gesto e assenta
        M.yaw = yawOf(i, t) + ent * 1.35 * sg * (out ? -1 : 1); M.pitch = clamp(a * 0.4, 0, 0.9); M.dy = ent * L.h * (out ? 0.25 : 0.12); M.sc = 1; M.al = k;
        M.rot = fWob > 0.05 && !out ? fWob * 0.35 * Math.sin(ent * Math.PI * 3) * ent : 0;   // CONTOUR: balança ao chegar
        morphX(o, sg, false, L);
        if (fSk > 0.05 && !out) fr = Math.max(fr, fSk * ent);                              // DISTORTION: chega fatiada
        withM(ctx, L, () => drawGlyph(ctx, Pp, L, a, pass ? tStyle : 0, pass ? fr : 0, { yaw: M.yaw, pitch: M.pitch, dep: pass ? dep3 : 0 }));
      }
      // BENO (perc): entra no lugar do pedaço da frase embaixo dela
      for (let z = 0; z < BL4.length && z < ZN; z++) {
        const b = clamp(PZ[z] * 2 - 1, 0, 1); if (b <= 0) continue;
        let a = 0, fr = 0; for (const s of shocks) { const v = shockAt(z, ZN, t, s); a += v; fr = Math.max(fr, s.frag * Math.abs(v)); }
        const L = BL4[z], sg = z % 2 ? 1 : -1, ag = t - zT[z], sp2 = t - spinT[z];
        L.skew += mSk * 0.35;
        M.yaw = yawOf(z * 3 + 1, t); M.pitch = clamp(a * 0.4, 0, 0.9); M.dy = 0; M.sc = 1; M.al = 1;
        M.rot = mWob > 0.05 && ag > 0 ? mWob * 0.3 * Math.sin(ag * 8) * Math.exp(-ag * 2) : 0;   // CONTOUR: balança ao chegar
        if (sp2 >= 0 && sp2 < mDur * 1.4) { const q = smooth(sp2 / (mDur * 1.4)) * TAU; if (mStyle === 1) M.pitch += q; else M.yaw += q * sg; }   // uma volta
        morphX(1 - b, sg, true, L);
        withM(ctx, L, () => drawGlyph(ctx, pass ? Pb : Pp, L, a, pass ? (sb ?? tStyle) : 0, pass ? fr : 0, { yaw: M.yaw, pitch: M.pitch, dep: pass ? dep3 : 0, col: eb }));
      }
      if (pass === 0) ctx.restore();
    }
  }
  // o "05 anos" (baixo): entra letra por letra, girando como moeda; gira e orbita com o baixo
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
    const exx = E3.x * size * 0.07 * persp, eyy = E3.y * size * 0.07 * persp;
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
      const N = 40, trm = waveTrem > 0.02 ? waveTrem : 0;
      // 3D: verdes = chão (a de baixo na frente), azuis = teto (a de cima na frente)
      const far = green ? 1 - j / (NG - 1) : j / (NB - 1), sc = 1 / (1 + far * 0.9 * persp3), hx = W * ((green ? 0.31 : 0.75) + Math.sin(camYaw) * 0.12), hy = H * ((green ? 0.47 : 0.5) + Math.sin(camPitch) * 0.08);
      for (let i = 0; i < N; i++) {
        const u = u0 + (u1 - u0) * i / (N - 1);
        const X = (x0 + u * (x1 - x0)) * W, Y = (y0 + (green ? 0.045 : 0.032) * wf(u * (green ? 7 : 9) + (green ? -1 : 1) * ph * waveDir + j * 0.22) * A * (green ? 1 : 0.4 + u)) * H + (trm ? Math.sin(t * 9 + i * 0.9 + j) * trm * 2.5 : 0);
        RX[i] = hx + (X - hx) * sc; RY[i] = hy + (Y - hy) * sc;
      }
      brush(g, N, Math.max(0.8, H * (green ? 0.0045 : 0.0035)) * (lineFrom === 4 ? 0.6 + 0.4 * Math.sin(j) : 1) * (0.35 + 0.65 * sc));
    }
    g.globalAlpha = 1;
    keyboard(g, W, H, P, [0.02, 0.12], [1.05, 0.66], 0.3, 0, NY, P.yel, t, vis);   // a 1ª tecla (dó 3) inteira dentro do quadro
    keyboard(g, W, H, P, [0.3, 1.12], [1.08, 0.5], 0.27, NY, NC, P.cream, t, vis);
  }
  // um teclado em 3D: uma tábua em faixa diagonal que gira devagar (perspectiva), teclas com altura. As teclas
  // chegam (de onde o SWEEP manda); uma onda lenta sobe e desce por elas; as do acorde afundam e acendem.
  const sideCache = new Map();
  const sideOfCol = (c, P) => { const k = c + P.ink; let v = sideCache.get(k); if (!v) { if (sideCache.size > 64) sideCache.clear(); v = mixHex(c, lum(c) > 0.35 ? '#1c1a15' : P.ink, 0.45); sideCache.set(k, v); } return v; };
  const QX = new Float32Array(8), QY = new Float32Array(8);
  function block(g, n) {   // QX/QY[0..n-1] = base, [n..2n-1] = topo: laterais (escuras) e topo
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; g.beginPath(); g.moveTo(QX[i], QY[i]); g.lineTo(QX[j], QY[j]); g.lineTo(QX[n + j], QY[n + j]); g.lineTo(QX[n + i], QY[n + i]); g.closePath(); g.fill(); g.stroke(); }
  }
  const keyShown = (id, t) => (kOn[id] ? smooth((t - kIn[id]) / (1.1 - keySoft * 0.5)) : 1 - smooth((t - kOut[id]) / 0.6));
  const downOf = (p0, p1, t) => (t < p0 ? 0 : smooth((t - p0) / 0.06) * (1 - smooth((t - p1) / 0.3)));
  function keyboard(g, W, H, P, a, b, wid, off, N, col, t, vis) {
    const ax = a[0] * W, ay = a[1] * H, bx2 = b[0] * W, by2 = b[1] * H, L = Math.hypot(bx2 - ax, by2 - ay), ux = (bx2 - ax) / L, uy = (by2 - ay) / L, vx = -uy, vy = ux, hw = wid * H / 2;
    const kw = L / N, mag = vis.magnet || 0, hl = [P.p2, P.blu, P.grn, P.bg, P.ink][hlCol];
    const cxk = (ax + bx2) / 2, cyk = (ay + by2) / 2, f = Math.max(W, H) * 1.7;
    const yawK = Math.sin(t * 0.13 + off * 0.1) * 0.3 * Math.min(1.6, persp) + kbTurn * (off ? -1 : 1), pitK = Math.sin(t * 0.17 + off) * 0.25 * Math.min(1.6, persp);
    const syw = Math.sin(yawK), cyw = Math.cos(yawK), spt = Math.sin(pitK), cpt = Math.cos(pitK), th = hw * 0.26 * persp;
    // ponto da tábua: s ao longo, v de lado, h pra cima (na direção contrária à profundidade da tela)
    const P3 = (s, v, h, o) => { const sl = s - L / 2, z = sl * syw + v * spt, sc = f / (f + z), X = (ux * sl * cyw + vx * v * cpt) * sc, Y = (uy * sl * cyw + vy * v * cpt) * sc; QX[o] = cxk + X - E3.x * h * sc; QY[o] = cyk + Y - E3.y * h * sc; };
    const dk = dark(P);   // pretas e contorno sempre escuros (mesmo com a tinta clara)
    g.lineWidth = Math.max(1, H * 0.003); g.strokeStyle = dk;
    const vis2 = new Float32Array(N), hgt = new Float32Array(N), asc = ux * E3.x + uy * E3.y > 0;   // ordem de desenho: de trás pra frente
    for (let q = 0; q < N; q++) {
      const i = asc ? q : N - 1 - q, id = off + i, e = keyShown(id, t); vis2[i] = e; if (e <= 0) continue;
      const out = !kOn[id];
      const down = downOf(press[id], pressEnd[id], t) + (mag > 0.2 ? Math.max(0, Math.sin(t * 2 - i * 0.6)) * mag * 0.4 : 0);
      const wave = Math.sin(t * 1.1 - i * 0.45) * 0.22;      // a onda lenta que passa pelo teclado
      let ds = 0, dv = 0, up = 0; const u = out ? 0 : 1 - e;
      if (keyFrom === 0) up = hw * 2.5 * u; else if (keyFrom === 1) dv = -hw * 1.2 * u; else if (keyFrom === 2) dv = hw * 1.2 * u; else if (keyFrom === 3) ds = -kw * 3 * u; else ds = kw * 3 * u;   // desce do alto, de trás, da frente, de um lado, do outro
      const h = th * clamp(1 - 0.8 * Math.min(1, down) + wave, 0.08, 1.5) + up, tl = keyTiltA[id] * kw * 2.5;
      hgt[i] = h;
      const s0 = i * kw + kw * 0.04 + ds, s1 = (i + 1) * kw - kw * 0.04 + ds;
      g.globalAlpha = e;
      const kc = down > 0.3 ? hl : col;
      P3(s0 - tl, -hw + dv, up, 0); P3(s1 - tl, -hw + dv, up, 1); P3(s1 + tl, hw + dv, up, 2); P3(s0 + tl, hw + dv, up, 3);
      P3(s0 - tl, -hw + dv, h, 4); P3(s1 - tl, -hw + dv, h, 5); P3(s1 + tl, hw + dv, h, 6); P3(s0 + tl, hw + dv, h, 7);
      g.fillStyle = sideOfCol(kc, P); block(g, 4);
      g.fillStyle = kc; g.beginPath(); g.moveTo(QX[4], QY[4]); g.lineTo(QX[5], QY[5]); g.lineTo(QX[6], QY[6]); g.lineTo(QX[7], QY[7]); g.closePath(); g.fill(); g.stroke();
    }
    // as pretas: mais altas, por cima das brancas (só entram com as duas vizinhas); as do acorde afundam e acendem
    for (let q = 1; q < N; q++) {
      const i = asc ? q : N - q, m = i % 7; if (m === 3 || m === 0) continue;
      const e = Math.min(vis2[i - 1], vis2[i]); if (e <= 0.05) continue;
      const dn = downOf(pressB[off + i], pressBEnd[off + i], t), s = i * kw, bwid = kw * 0.32, h0 = (hgt[i - 1] + hgt[i]) / 2, h1 = h0 + th * 0.55 * (1 - 0.7 * dn);
      const bc = dn > 0.3 ? hl : dk;
      g.globalAlpha = e;
      P3(s - bwid, -hw, h0, 0); P3(s + bwid, -hw, h0, 1); P3(s + bwid, hw * 0.15, h0, 2); P3(s - bwid, hw * 0.15, h0, 3);
      P3(s - bwid, -hw, h1, 4); P3(s + bwid, -hw, h1, 5); P3(s + bwid, hw * 0.15, h1, 6); P3(s - bwid, hw * 0.15, h1, 7);
      g.fillStyle = sideOfCol(bc, { ink: P.cream }); block(g, 4);
      g.fillStyle = bc; g.beginPath(); g.moveTo(QX[4], QY[4]); g.lineTo(QX[5], QY[5]); g.lineTo(QX[6], QY[6]); g.lineTo(QX[7], QY[7]); g.closePath(); g.fill(); g.stroke();
    }
    g.globalAlpha = 1;
  }
  function drawPanel(ctx, P, t, S, vis) {
    const pw = L0.pw, ph = L0.ph, D = S.DPR, cw = Math.max(2, Math.round(pw * D)), chh = Math.max(2, Math.round(ph * D));
    if (PC.width !== cw || PC.height !== chh) { PC.width = cw; PC.height = chh; pctx = PC.getContext('2d'); }
    pctx.setTransform(D, 0, 0, D, 0, 0);
    panelContent(P, t, pw, ph, vis);
    ctx.drawImage(PC, 0, 0, cw, chh, L0.px, L0.py, pw, ph);
    // a moldura (vem com o teclado): um traço à mão, cada lado se desenhando do seu canto
    const lw = Math.max(1.5, Math.min(L0.W, L0.H) * 0.0035 * 1.6), x0 = L0.px, y0 = L0.py, x1 = x0 + pw, y1 = y0 + ph;
    const SIDES = [[x0, y0, x1, y0], [x1, y0, x1, y1], [x1, y1, x0, y1], [x0, y1, x0, y0]];
    ctx.strokeStyle = dark(P); ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (let s = 0; s < 4; s++) {
      const e = shown(FR, s, t, 1.2); if (e <= 0) continue;
      const sd = SIDES[s], out = isOut(FR, s), k = out ? 1 : e, len = Math.hypot(sd[2] - sd[0], sd[3] - sd[1]), nx = -(sd[3] - sd[1]) / len, ny = (sd[2] - sd[0]) / len;
      ctx.globalAlpha = out ? e : 1;
      ctx.beginPath();
      for (let i = 0; i <= 24; i++) {
        const u = (i / 24) * k, wv = Math.sin(u * Math.PI * 3 + t * 0.8 + s) * 0.25 * lw * 2.2;
        const x = sd[0] + (sd[2] - sd[0]) * u + nx * wv, y = sd[1] + (sd[3] - sd[1]) * u + ny * wv;
        if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
      }
      ctx.stroke();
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
  // a batida da máquina de escrever: a letra chega rápido, prensada, e assenta (um pouco torta)
  const strikeOf = (idx, t) => { const live = idx < TX.n; return live ? clamp((t - (TX.at[idx] ?? -9)) / 0.09, 0, 1) : 1 - smooth((t - (TX.out[idx] ?? -9)) / 0.35); };
  // FORTALEZA boiando na onda (hi-hat, à máquina), em bloco 3D virando com a inclinação da onda
  function drawFortaleza(ctx, P, t) {
    let w100 = 0; for (const ch of FORT) w100 += letterW(ctx, ch, 100);
    const target = L0.pw * (L0.port ? 0.86 : 0.56), size = Math.floor(Math.min(L0.ph * 0.3, target / (w100 / 100 * 1.1)));
    const x0 = L0.px + L0.pw * 0.05, yb = L0.py + L0.ph * 0.88, A = L0.ph * 0.05 * waveA, kk = 1.6, dk = dark(P);
    ctx.font = `${size}px ${TITLE}`; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.lineJoin = 'round';
    let x = x0;
    for (let i = 0; i < 9; i++) {
      const cw = letterW(ctx, FORT[i], size) * 1.1, cx = x + cw / 2; x += cw;
      const live = i < TX.n, e = strikeOf(i, t); if (e <= 0) continue;
      const u = (cx - x0) / target, ph2 = u * kk * TAU * 0.5 - wavePh * waveDir, y = yb + wf(ph2) * A, dydx = (wf(ph2 + 0.05) - wf(ph2 - 0.05)) / 0.1 * A * (kk * Math.PI) / target;
      const j = (t - fortJ[i]) / 0.9, lift = j >= 0 && j < 1 ? Math.sin(Math.PI * Math.pow(j, 0.6)) * size * 0.16 * intensity : 0;
      const yaw = clamp(Math.atan(dydx) * 1.3 + Math.sin(t * 0.6 + i * 0.7) * 0.25, -1.4, 1.4), cyw = Math.max(0.08, Math.cos(yaw));
      const st = live ? e : 1, sc = 1 + 0.3 * (1 - st);                                  // prensada: chega grande e assenta
      const dep = size * 0.085 * persp * (live ? st : 1), ox = (E3.x + Math.sin(yaw) * 1.1) * dep / Math.max(0.25, cyw), oy = E3.y * dep, nL = clamp(Math.round(Math.hypot(ox * cyw, oy) / 1.6), 2, 9);
      ctx.save(); ctx.globalAlpha = live ? 0.35 + 0.65 * st : e; ctx.translate(cx, y - lift + (TX.jy[i] || 0) * size - (1 - st) * size * 0.12); ctx.rotate(Math.atan(dydx) * 0.8 + (TX.jr[i] || 0)); ctx.scale(cyw * sc, sc);
      ctx.fillStyle = dk; for (let k = nL; k >= 1; k--) ctx.fillText(FORT[i], ox * k / nL, oy * k / nL);
      ctx.lineWidth = size * 0.06; ctx.strokeStyle = dk; ctx.strokeText(FORT[i], 0, 0); ctx.fillStyle = P.yel; ctx.fillText(FORT[i], 0, 0);
      ctx.restore();
      if (live && i === TX.n - 1) { cursor[0] = cx; cursor[1] = y; cursor[2] = size * 0.7; }
    }
  }
  // 5 DE DEZEMBRO e a mensagem: continuam à máquina (hi-hat), sem cursor
  function drawBottom(ctx, P, t) {
    const bh = L0.bh, x = L0.bx, y = L0.by;
    if (bh < 10) return;
    const big = Math.min(bh * 0.5, L0.bw * (L0.port ? 0.085 : 0.055)), small = Math.max(10, Math.min(bh * 0.2, big * 0.42));
    const parts = textAll().split('\n'), o1 = parts[0].length + 1, o2 = o1 + parts[1].length + 1;
    ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left'; ctx.fillStyle = P.ink;
    const line = (str, offset, size, yy, maxW) => {
      let xx = x;
      for (let i = 0; i < str.length; i++) {
        const idx = offset + i, live = idx < TX.n, k = strikeOf(idx, t);
        if (!live && k <= 0) break;
        const cw = letterW(ctx, str[i], size); if (xx - x + cw > maxW) break;
        if (k > 0) {
          const sc = live ? 1 + 0.25 * (1 - k) : 1;
          ctx.save(); ctx.globalAlpha = live ? 0.35 + 0.65 * k : k; ctx.font = `${size}px ${TITLE}`;
          ctx.translate(xx + cw / 2, yy + (TX.jy[idx] || 0) * size * 0.6); ctx.rotate((TX.jr[idx] || 0) * 0.6); ctx.scale(sc, sc); ctx.fillText(str[i], -cw / 2, 0); ctx.restore();
        }
        xx += cw; if (live && idx === TX.n - 1) { cursor[0] = xx; cursor[1] = yy; cursor[2] = size; }
      }
    };
    line(parts[1], o1, big, y + big * 0.9, L0.bw);
    if (TX.n > o2 || (TX.out[o2] ?? -9) > t - 0.4) line(parts[2], o2, small, y + big * 0.9 + small * 1.25, L0.bw * (L0.port ? 1 : 0.7));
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
  // a tinta de agora: as cores das coisas se dissolvem na nova, no tempo da troca
  function paletteNow(t, pi) {
    if (pi !== palShown) { palFrom = { ...curPal }; palMixT = t; palShown = pi; }
    const k = soft((t - palMixT) / palDur), T = PALS[pi];
    if (k >= 1) { curPal = T; return T; }
    const o = { name: T.name }; for (const key of PKEYS) o[key] = mixHex(palFrom[key], T[key], k); curPal = o; return o;
  }
  // o fundo: a cor nova entra por cima da velha, na forma que o SHAPE da caixa mandou
  function drawBackground(ctx, W, H, t, bg) {
    if (!tr) { ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H); return; }
    const k = clamp((t - tr.t0) / tr.dur, 0, 1);
    if (k >= 1) { tr = null; ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H); return; }
    ctx.fillStyle = tr.from; ctx.fillRect(0, 0, W, H);
    const e = soft(k), wv = tr.soft, o = tr.org, sd = tr.seed;
    if (tr.dist > 0.05 && tr.shape < 3) {   // DISTORTION: a placa da 2ª tinta sai do registro, um pouco à frente
      const m = tr.dist * Math.min(W, H) * 0.035 * persp * (1 - e * 0.5);
      ctx.save(); ctx.translate(Math.cos(sd) * m, Math.sin(sd) * m); ctx.globalAlpha = 0.85; shapeFill(ctx, W, H, t, tr.p2, Math.min(1, e * 1.08), wv, o, sd); ctx.restore();
    }
    shapeFill(ctx, W, H, t, tr.to, e, wv, o, sd);
  }
  function shapeFill(ctx, W, H, t, col, e, wv, o, sd) {
    ctx.fillStyle = col;
    if (tr.shape === 0) {   // uma mancha de tinta que se espalha (SWEEP: de onde) com a borda ondulada (CONTOUR)
      const pts = [[0.5, 0.5], [0, 0.5], [1, 0.5], [0.5, 0], [tr.cx, tr.cy]][o], cx = pts[0] * W, cy = pts[1] * H, rmax = Math.hypot(Math.max(cx, W - cx), Math.max(cy, H - cy)) * 1.15, r = rmax * e;
      ctx.beginPath();
      for (let i = 0; i <= 48; i++) { const a = i / 48 * TAU, rr = r * (1 + (0.03 + 0.16 * wv) * Math.sin(a * 5 + sd + t * 2) + 0.05 * wv * Math.sin(a * 11 - t * 3)); ctx.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); }
      ctx.closePath(); ctx.fill();
    } else if (tr.shape === 1) {   // uma faixa que passa (SWEEP: direção), frente ondulada
      const horiz = o === 0 || o === 1 || o === 4, Lx = horiz ? W : H, Ly = horiz ? H : W, amp = Lx * (0.01 + 0.06 * wv);
      ctx.beginPath();
      const pos = (u) => { const w2 = amp * Math.sin(u * TAU * 2 + sd + t * 3); if (o === 4) return [Lx / 2 - (Lx / 2 + amp) * e - w2, Lx / 2 + (Lx / 2 + amp) * e + w2]; const f = (Lx + 2 * amp) * e - amp + w2; return o === 1 || o === 3 ? [Lx - f, Lx] : [0, f]; };
      const N = 24, A2 = [], B2 = [];
      for (let i = 0; i <= N; i++) { const u = i / N, [p0, p1] = pos(u); A2.push([p0, u * Ly]); B2.push([p1, u * Ly]); }
      const P2 = (p) => (horiz ? p : [p[1], p[0]]);
      A2.forEach((p, i) => { const q = P2(p); if (i) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); });
      for (let i = B2.length - 1; i >= 0; i--) { const q = P2(B2[i]); ctx.lineTo(q[0], q[1]); }
      ctx.closePath(); ctx.fill();
    } else if (tr.shape === 2) {   // persiana: faixas que abrem uma depois da outra (SWEEP: em pé, deitada, diagonal…)
      const n = 9, vert = o !== 1 && o !== 3, Lx = vert ? W : H, Ly = vert ? H : W, bw = Lx / n;
      for (let i = 0; i < n; i++) {
        const ii = o === 2 || o === 3 ? n - 1 - i : i, d = o === 4 ? ((i * 7 + sd) % n) / n : ii / n, q = clamp((e * (1 + 0.6 + wv * 0.6) - d * (0.6 + wv * 0.6)), 0, 1);
        if (q <= 0) continue;
        const w2 = bw * soft(q);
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
    } else { ctx.globalAlpha = e; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }   // dissolve
  }

  const S = createStage(canvas, (dt, t) => {
    const ctx = S.ctx, vis = VIS();
    if (L0.W !== S.W || L0.H !== S.H) { layout(S.W, S.H); metrics.clear(); }
    leaving(t);
    // o acorde fica apertado enquanto o trig segura
    const fm = FM(); if (fm && fm.trackOfRole) { const ti = fm.trackOfRole('chord'), T = ti >= 0 && fm.tracks ? fm.tracks[ti] : null; if (T && T.gateOpen && t - lastChordT < 30) for (let i = 0; i < NK; i++) { if (pressEnd[i] > t - 0.05 && press[i] >= lastChordT) pressEnd[i] = Math.max(pressEnd[i], t + 0.1); if (pressBEnd[i] > t - 0.05 && pressB[i] >= lastChordT) pressBEnd[i] = Math.max(pressBEnd[i], t + 0.1); } }
    waveA += (waveAT - waveA) * ex(2.2, dt); waveAT += (1 - waveAT) * ex(waveK, dt); wavePh += dt * (0.5 + waveA * 0.5) * (0.5 + 0.5 * intensity); waveTrem *= Math.exp(-dt * 0.5);
    orb *= Math.exp(-dt * waveK * 0.6); orbAng += dt * (0.8 + orb * 1.6) * orbDir; btrem *= Math.exp(-dt * 0.6); misreg *= Math.exp(-dt * 1.1);
    for (let i = shocks.length - 1; i >= 0; i--) if (t - shocks[i].t0 > shocks[i].life + 0.5) shocks.splice(i, 1);
    // a câmera balança devagar (LFO de giro e de perspectiva empurram); o volume de tudo acompanha
    camYaw = Math.sin(t * 0.11) * 0.5 + (vis.rot || 0) * 0.4; camPitch = Math.sin(t * 0.083 + 1.3) * 0.4 + (vis.persp || 0) * 0.3;
    E3.x = 0.45 + Math.sin(camYaw) * 0.75; E3.y = 0.55 + Math.sin(camPitch) * 0.5;
    kbTurn += (kbTurnT - kbTurn) * ex(1.4, dt); kbTurnT *= Math.exp(-dt * 0.35);
    if (vis.frag > 0.05 && R() < vis.frag * dt * 6) dust(0.2 * vis.frag, { ...NEU }, t);   // LFO: poeira entre as notas
    const pi = vis.hue > 0.2 ? (pal + 1 + Math.round(vis.hue * 2)) % PALS.length : vis.hue < -0.2 ? (pal + 3) % PALS.length : pal, P = paletteNow(t, pi);
    drawBackground(ctx, S.W, S.H, t, P.bg);
    ctx.save();
    if (vis.pos || vis.rot || vis.scale) { ctx.translate(S.W / 2 + vis.pos * S.W * 0.03, S.H / 2); ctx.rotate(vis.rot * 0.05); ctx.scale(1 + vis.scale * 0.08, 1 + vis.scale * 0.08); ctx.translate(-S.W / 2, -S.H / 2); }
    drawPanel(ctx, P, t, S, vis);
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

  const wordNow = () => { let b = 0; for (let z = 0; z < ZN; z++) b += zDir[z]; return b === 0 ? WORDS[1] : b === ZN ? WORDS[0] : `FESTA → BENO ${b}/${ZN}`; };
  const state = () => {
    const parts = PT.reduce((n, p) => n + (p.on ? 1 : 0), 0), keys = onCount(0, NK);
    return { ...counts, word: wordNow(), mode, palette: PALS[pal].name, style: tStyle, deform: dType, chord: chordName, chordNotes: chordNotes.slice(),
      built: { titulo: TT.n, beno: bn, linhas: LI.n, teclas: keys, moldura: FR.n, texto: TX.n, granulado: +grainL.toFixed(2), anos: BA.n },
      wave: +waveA.toFixed(2), orb: +orb.toFixed(2), particles: parts, morph: mStyle, transition: tr ? tr.shape : -1, message: msg, fonts: fontsOK, intensity, persp,
      objects: parts + TT.n + LI.n + keys + FR.n + BA.n + bn, quality: +S.quality.toFixed(2) };
  };
  const setMode = (m) => { m = String(m).toLowerCase(); mode = m === 'beno' || m === 'festa' ? m : 'auto'; if (mode === 'beno') allZones(1); else if (mode === 'festa' || now() - last.perc > holdBars * 4 * beatLen()) allZones(0); return mode; };
  return {
    hit, reset, canvas, state, clock,
    destroy: () => { S.destroy(); pats.clear(); metrics.clear(); },
    setText: (m) => { setMode(m); },
    getText: () => mode,
    nextText: () => setMode(mode === 'auto' ? 'beno' : mode === 'beno' ? 'festa' : 'auto'),
    setHoldBars: (n) => { if (Number.isFinite(+n) && +n >= 0.25) holdBars = +n; },
    setIntensity: (x) => { if (Number.isFinite(+x)) intensity = clamp(+x, 0, 2); },
    setSpeed: (x) => { if (Number.isFinite(+x)) intensity = clamp(+x, 0, 2); },
    setPerspective: (x) => { if (Number.isFinite(+x)) persp = clamp(+x, 0.5, 2.5); },
    setBpm: (b) => { if (b > 30 && b < 300) bpm = b; },
    setMessage: (s) => { msg = String(s == null ? '' : s).slice(0, 80); },
    getMessage: () => msg,
  };
}
