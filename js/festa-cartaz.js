/* SESSÃO 6 — FESTA LÁ EM CIMA · 5 DE DEZEMBRO · FORTALEZA: o cartaz vivo.

   Referência: o cartaz dos 5 anos da Festa Lá em Cima (fora da estética Bauhaus das outras sessões).
   Impressão de risografia: fundo laranja, tinta quase preta, creme, amarelo, verde e azul-violeta,
   granulado e pontilhado de spray. Um quadro com moldura de recortes de ruído; dentro, dois teclados
   de piano em diagonal (amarelo e creme), um campo de linhas onduladas verde e outro azul (curvas de
   nível), uma mancha verde. No alto o título em letras condensadas pesadas e o "05 anos" em letra
   cursiva por cima; FORTALEZA anda numa onda dentro do quadro; embaixo, 5 DE DEZEMBRO + a mensagem
   (escrita no rodapé da sessão) e 05.12.

   A palavra do título continua como era: BENO, e FESTA LÁ EM CIMA enquanto o ACORDE toca (com folga
   de 2 compassos; com MIDI Clock, troca na cabeça do compasso). Botões Auto / BENO / Festa, tecla T.
   As letras viram como placas (uma a uma) na troca.

   - KICK   as letras saltam e se refazem; o teclado amarelo toca uma nota. COLOR o jeito da letra
            (chapada, contorno, impressão dupla, listrada, pontilhada) · SHAPE a deformação (cresce,
            estica, inclina, onda, derrete) · SWEEP de onde vem a onda de choque · CONTOUR mola ·
            DISTORTION as letras se fatiam (desregistro) · DECAY quanto dura · FORTALEZA pula, letra a letra
   - TONE   as ondas sobem e o "05 anos" gira e orbita. COLOR sentido · SHAPE forma da onda (seno,
            triângulo, quadrada, serra, irregular) · SWEEP a órbita (círculo, oito, balanço, pulo,
            espiral) · CONTOUR mola · DISTORTION tremor · DECAY quanto dura
   - METAL  micropartículas saem das letras. COLOR (ponto, quadrado, triângulo, agulha, cruz) ·
            SHAPE porte e quinas · SWEEP (explosão, sobe, de lado, espiral, vem pra frente) ·
            CONTOUR vibração · DISTORTION dispersão · DECAY vida
   - SNARE  as cores trocam (outra placa de tinta) e o quadro se parte em pedaços que voltam.
            COLOR qual paleta (a próxima, clara, escura, invertida, qualquer) · SHAPE quantos pedaços ·
            SWEEP pra onde vão · CONTOUR força · DISTORTION desregistro das tintas · DECAY quanto dura
   - PERC   adesivos recortados (disco, estrela, sol, nota, onda) colam em volta e somem
   - CHORD  o título se multiplica (cópias em fila, grade, leque, escada, túnel = COLOR; quantas =
            SHAPE; SWEEP balanço; CONTOUR entram letra a letra; DISTORTION inclinadas; DECAY quanto
            duram) e o teclado creme toca o acorde
   Delay/reverb: as mesmas coisas, mais fracas. LFO: posição, giro, escala, inclinação, ondas, cor,
   gravidade, teclas, espaçamento, granulado.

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

export function createFestaPoster(canvas, opts = {}) {
  // ---------- texturas (feitas uma vez) ----------
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const grain = mk(180, 180);
  { const g = grain.getContext('2d'); for (let i = 0; i < 2600; i++) { g.fillStyle = R() < 0.65 ? 'rgba(20,16,10,0.16)' : 'rgba(255,248,230,0.13)'; const s = R() < 0.85 ? 1 : 2; g.fillRect((R() * 180) | 0, (R() * 180) | 0, s, s); } }
  const speck = mk(96, 14);
  { const g = speck.getContext('2d'); g.fillStyle = '#f5efe0'; g.fillRect(0, 0, 96, 14); g.fillStyle = '#1c1a15'; for (let i = 0; i < 640; i++) g.fillRect((R() * 96) | 0, (R() * 14) | 0, R() < 0.7 ? 1 : 2, R() < 0.7 ? 1 : 2); }
  const sprays = new Map();   // spray pontilhado (mais denso de um lado), por cor
  function spray(col) {
    if (sprays.has(col)) return sprays.get(col);
    const c = mk(220, 220), g = c.getContext('2d'); g.fillStyle = col;
    for (let i = 0; i < 9000; i++) { const x = R() * 220, y = R() * 220, d = Math.pow(x / 220, 2.2); if (R() < d) g.fillRect(x | 0, y | 0, R() < 0.8 ? 1.2 : 2, R() < 0.8 ? 1.2 : 2); }
    sprays.set(col, c); return c;
  }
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
  let pal, palPrev, palT, palLife, word, prevWord, flipT, mode = opts.start === 'festa' ? 'festa' : 'auto', holdBars = 2, msg = opts.message || '5 anos de festa · vem dançar com a gente';
  let intensity = 1, persp = 1, bpm = null, lastChordT, chordLive, lastClockT, pendingSwitch, counts;
  let tStyle, dType, shocks, keysY, keysC, curKey, ghosts, ghostT, ghostLife, ghostLay, ghostN, ghostArt, ghostSw, ghostSk;
  let waveA, waveAT, waveShape, waveDir, wavePh, waveTrem, waveK, orb, orbMode, orbDir, orbAng, orbK, bx, by, bvx, bvy, btrem;
  let frags, fragN, fragDir, fragForce, fragT, fragLife, misreg, misregT, fortJ;
  const PT = Array.from({ length: 320 }, () => ({ on: false }));
  const SC = Array.from({ length: 16 }, () => ({ on: false }));
  const NY = 22, NC = 17;

  function reset() {
    pal = 0; palPrev = 0; palT = -9; palLife = 1e9; word = mode === 'festa' ? 1 : 0; prevWord = word; flipT = -9; lastChordT = -99; chordLive = false; lastClockT = -9; pendingSwitch = false;
    counts = { kicks: 0, basses: 0, hats: 0, snares: 0, percs: 0, chords: 0, echoes: 0, flips: 0, notes: 0 };
    tStyle = 0; dType = 0; shocks = []; keysY = new Float32Array(NY).fill(-9); keysC = new Float32Array(NC).fill(-9); curKey = 0;
    ghosts = 0; ghostT = -9; ghostLife = 1; ghostLay = 0; ghostN = 0; ghostArt = 0; ghostSw = 0; ghostSk = 0;
    waveA = 1; waveAT = 1; waveShape = 0; waveDir = 1; wavePh = 0; waveTrem = 0; waveK = 1; orb = 0; orbMode = 0; orbDir = 1; orbAng = 0; orbK = 1; bx = 0; by = 0; bvx = 0; bvy = 0; btrem = 0;
    frags = []; fragN = 0; fragDir = 0; fragForce = 0; fragT = -9; fragLife = 1; misreg = 0; misregT = 0; fortJ = new Float32Array(9).fill(-9);
    for (const p of PT) p.on = false; for (const s of SC) s.on = false;
  }

  // ---------- tempo da música (pra BENO ↔ FESTA) ----------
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

  // ---------- instrumentos ----------
  function kick(v, c) {
    const t = now(); counts.kicks++;
    tStyle = st5(c.color); dType = st5(c.shape);
    shocks.push({ t0: t, v: (0.55 + 0.45 * v) * intensity, dir: st5(c.sweep), el: c.contour, life: ANC(c.decay, [0.18, 0.35, 0.6, 1.1, 2]), frag: c.dist });
    if (shocks.length > 6) shocks.shift();
    keysY[curKey] = t; curKey = (curKey + 1 + (c.sweep > 0.6 ? 2 : 0)) % NY; counts.notes++;
    fortJ[counts.kicks % 9] = t;
  }
  function bass(v, c) {
    counts.basses++;
    waveAT = Math.min(3.2, waveAT + (0.6 + 0.9 * v) * intensity); waveShape = st5(c.shape); waveDir = c.color > 0.5 ? -1 : 1;
    waveK = ANC(c.decay, [3, 1.8, 1, 0.55, 0.3]); waveTrem = Math.max(waveTrem, c.dist);
    orb = Math.min(2, orb + (0.5 + 0.8 * v) * intensity); orbMode = st5(c.sweep); orbDir = waveDir; orbK = ANC(c.contour, [14, 9, 6, 3.5, 2]); btrem = Math.max(btrem, c.dist);
  }
  function hat(v, c) {
    counts.hats++;
    const n = Math.round((4 + 14 * v) * (0.4 + 0.6 * intensity)), kind = st5(c.color), mode5 = st5(c.sweep), life = ANC(c.decay, [0.3, 0.55, 0.9, 1.6, 3]);
    for (let i = 0; i < n; i++) {
      const p = PT.find((q) => !q.on); if (!p) break;
      const L = titleLetters.length ? titleLetters[(R() * titleLetters.length) | 0] : { x: L0.tx + L0.tw / 2, y: L0.ty + L0.th / 2, h: 40 };
      p.on = true; p.born = now(); p.life = life * (0.7 + R() * 0.6); p.kind = kind; p.mode = mode5; p.x = L.x + (R() - 0.5) * L.h * 0.5; p.y = L.y - L.h * (0.2 + R() * 0.6);
      const a = R() * TAU, sp = (60 + R() * 160) * (1 + c.dist * 1.5);
      p.vx = Math.cos(a) * sp; p.vy = Math.sin(a) * sp; if (mode5 === 1) { p.vx *= 0.3; p.vy = -Math.abs(p.vy) - 80; } else if (mode5 === 2) { p.vx = (R() < 0.5 ? -1 : 1) * (120 + R() * 200); p.vy *= 0.25; } else if (mode5 === 3) { p.ox = p.x; p.oy = p.y; p.ang = a; p.rad = 4; }
      p.s = (2 + R() * 4) * (1 + c.shape * 1.6); p.vib = c.contour; p.c = (R() * 4) | 0; p.rot = R() * TAU;
    }
  }
  function snare(v, c) {
    counts.snares++;
    const org = st5(c.color), t = now(); palPrev = pal;
    if (org === 0) pal = (pal + 1) % PALS.length; else if (org === 1) pal = LIGHTP.filter((i) => i !== pal)[(R() * 3) | 0]; else if (org === 2) pal = DARKP.find((i) => i !== pal) ?? 1; else if (org === 3) pal = pal === 5 ? 0 : 5; else pal = (pal + 1 + ((R() * (PALS.length - 1)) | 0)) % PALS.length;
    palT = t; palLife = ANC(c.decay, [0.35, 0.9, 1e9, 1e9, 1e9]);
    fragN = 2 + Math.round(c.shape * 5); fragDir = st5(c.sweep); fragForce = (0.4 + c.contour * 1.6) * (0.6 + 0.4 * v) * intensity; fragT = t; fragLife = ANC(c.decay, [0.3, 0.6, 1.2, 2.4, 4]);
    frags = []; for (let i = 0; i < fragN * fragN; i++) frags.push({ a: R() * TAU, r: R(), rot: (R() - 0.5) * 0.4 });
    misreg = Math.max(misreg, (2 + c.dist * 14) * persp); misregT = R() * TAU;
  }
  function perc(v, c) {
    counts.percs++;
    const s = SC.find((q) => !q.on) || SC.reduce((a, b) => (a.born < b.born ? a : b));
    const side = R() < 0.5;
    const fam = st5(c.color); s.on = true; s.born = now(); s.life = ANC(c.decay, [1, 2, 3.5, 6, 10]); s.kind = fam ? [0, 1, 2, 3][fam - 1] + (fam === 4 && R() < 0.5 ? 1 : 0) : (R() * 5) | 0; s.r = (0.045 + 0.05 * c.shape + 0.02 * v) * Math.min(L0.W, L0.H);
    s.x = side ? L0.px + L0.pw * (0.05 + R() * 0.3) : L0.px + L0.pw * (0.65 + R() * 0.3); s.y = L0.py + L0.ph * (0.1 + R() * 0.8);
    s.vx = [0, 0, 1, -1, 0][st5(c.sweep)] * 30; s.vy = [-20, 25, 0, 0, -45][st5(c.sweep)]; s.rot = (R() - 0.5) * 0.6; s.vr = (R() - 0.5) * (0.5 + c.contour * 3); s.wob = c.contour; s.sk = c.dist; s.c = (R() * 4) | 0;
  }
  function chord(v, c) {
    counts.chords++;
    const t = now(); lastChordT = t; chordLive = true;
    if (mode === 'auto' && word !== 1) setWord(1);
    ghostLay = st5(c.color); ghostN = 1 + Math.round(c.shape * 3); ghostT = t; ghostLife = ANC(c.decay, [0.5, 1, 2.2, 4.5, 9]); ghostArt = c.contour; ghostSw = c.sweep; ghostSk = c.dist; ghosts = ghostN;
    const root = (R() * (NC - 5)) | 0; for (const k of [0, 2, 4]) keysC[root + k] = t; counts.notes += 3;
  }
  function echo(type, v, c) {
    counts.echoes++;
    if (type === 'kick') { shocks.push({ t0: now(), v: v * 0.4 * intensity, dir: st5(c.sweep), el: c.contour, life: 0.3, frag: 0 }); if (shocks.length > 6) shocks.shift(); }
    else if (type === 'hat') hat(v * 0.5, c);
    else if (type === 'bass') { waveAT = Math.min(3.2, waveAT + 0.2 * v); orb = Math.min(2, orb + 0.15 * v); }
    else if (type === 'snare') misreg = Math.max(misreg, 3 * persp);
    else if (type === 'perc') perc(v * 0.6, c);
    else if (type === 'chord') { const root = (R() * (NC - 5)) | 0; keysC[root] = now(); }
  }
  function hit(type, amount = 1, ctx) {
    const v = clamp(Number.isFinite(+amount) ? +amount : 1, 0, 1), c = ctx || { ...PR(type), v };
    if (c.replica) return echo(type, v, c);
    if (type === 'kick') kick(v, c); else if (type === 'bass') bass(v, c); else if (type === 'hat') hat(v, c);
    else if (type === 'snare') snare(v, c); else if (type === 'perc') perc(v, c); else if (type === 'chord') chord(v, c);
  }

  // ---------- desenho ----------
  const L0 = { W: 1, H: 1, tx: 0, ty: 0, tw: 1, th: 1, px: 0, py: 0, pw: 1, ph: 1, bx: 0, by: 0, bw: 1, bh: 1, port: false };
  let titleLetters = [];
  const metrics = new Map();
  function letterW(ctx, ch, size) { const k = ch + '|' + size; let w = metrics.get(k); if (w == null) { ctx.font = `${size}px ${TITLE}`; w = ctx.measureText(ch).width; metrics.set(k, w); } return w; }
  function layout(W, H) {
    const port = H > W * 1.05, m = Math.min(W, H) * 0.035;
    L0.W = W; L0.H = H; L0.port = port;
    L0.tx = m; L0.ty = m; L0.tw = W - 2 * m; L0.th = H * (port ? 0.2 : 0.19);
    L0.px = m; L0.py = L0.ty + L0.th + H * 0.035; L0.pw = W - 2 * m; L0.ph = H * (port ? 0.5 : 0.53);
    L0.bx = m; L0.by = L0.py + L0.ph + H * 0.025; L0.bw = W - 2 * m; L0.bh = H - m - L0.by;
  }
  // as letras de uma palavra no espaço do título (uma ou duas linhas)
  function wordLetters(ctx, wi, out) {
    out.length = 0;
    const text = WORDS[wi], lines = wi === 1 && L0.port ? ['FESTA LÁ', 'EM CIMA'] : [text], lh = L0.th / lines.length;
    let size = lh / 0.88;   // Anton: as maiúsculas têm ~0,74 do tamanho da fonte (folga pro acento do LÁ)
    for (const ln of lines) { let w = 0; for (const ch of ln) w += letterW(ctx, ch, 100); size = Math.min(size, L0.tw / (w / 100) * (wi === 0 ? 0.62 : 1)); }
    size = Math.floor(size);
    lines.forEach((ln, li) => {
      let w = 0; for (const ch of ln) w += letterW(ctx, ch, size);
      const extra = wi === 0 ? Math.min(size * 0.5, (L0.tw - w) / Math.max(1, ln.length - 1)) : 0, tot = w + extra * (ln.length - 1);
      let x = L0.tx + (L0.tw - tot) / 2;
      const base = L0.ty + lh * (li + 1) - lh * 0.02;
      for (const ch of ln) { const cw = letterW(ctx, ch, size); out.push({ ch, x: x + cw / 2, y: base, w: cw, h: size * 0.74, size }); x += cw + extra; }
    });
    return out;
  }
  const OLD = [];
  // quanto cada letra está sendo empurrada pelas ondas de choque do kick
  function shockAt(i, n, t, s) {
    const u = n > 1 ? i / (n - 1) : 0.5, d = s.dir === 0 ? Math.abs(u - 0.5) * 2 : s.dir === 1 ? u : s.dir === 2 ? 1 - u : s.dir === 3 ? (i % 2) * 0.5 : Math.sin(u * Math.PI);
    const k = t - s.t0 - d * 0.16; if (k < 0) return 0;
    const amp = Math.exp(-k * 3 / s.life);
    return s.v * amp * (s.el > 0.05 ? Math.cos(k * (9 + s.el * 16)) : 1);
  }
  function drawGlyph(ctx, P, L, a, style, fragAmt, t) {
    ctx.save();
    ctx.translate(L.x, L.y);
    // a deformação do kick (SHAPE)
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
    if (fragAmt > 0.02) {   // fatias deslocadas (desregistro do kick DISTORTION)
      for (let s = 0; s < 3; s++) {
        ctx.save(); ctx.beginPath(); ctx.rect(-L.w, -L.h * (1 - s / 3) - 2, L.w * 2, L.h / 3 + 2); ctx.clip();
        paint((s - 1) * fragAmt * L.w * 0.35, 0); ctx.restore();
      }
    } else paint(0, 0);
    ctx.restore();
  }
  function drawTitle(ctx, P, t, vis) {
    const sp = 1 + (vis.artic || 0) * 0.15;
    // a troca BENO ↔ FESTA: as letras viram como placas, uma a uma
    const fl = t - flipT, flipping = fl < 0.9;
    wordLetters(ctx, word, titleLetters);
    for (const L of titleLetters) { L.x = L0.tx + L0.tw / 2 + (L.x - L0.tx - L0.tw / 2) * sp; L.skew = (vis.geom || 0) * 0.3; }
    const n = titleLetters.length;
    // as cópias do acorde (atrás)
    const ga = t - ghostT;
    if (ghosts && ga < ghostLife + 0.4) {
      const fade = ga > ghostLife ? 1 - (ga - ghostLife) / 0.4 : 1;
      for (let g = ghostN; g >= 1; g--) {
        ctx.save();
        const off = g * L0.th * 0.22 * persp, wv = ghostSw > 0.05 ? Math.sin(t * 3 + g) * ghostSw * L0.th * 0.12 : 0;
        if (ghostLay === 0) ctx.translate(0, off * 0.9 + wv);
        else if (ghostLay === 1) { ctx.translate((g % 2 ? -1 : 1) * L0.tw * 0.18, (g < 3 ? 1 : -1) * off * 0.5 + wv); ctx.translate(L0.W / 2, L0.ty + L0.th / 2); ctx.scale(0.55, 0.55); ctx.translate(-L0.W / 2, -L0.ty - L0.th / 2); }
        else if (ghostLay === 2) { ctx.translate(L0.W / 2, L0.ty + L0.th); ctx.rotate((g % 2 ? 1 : -1) * Math.ceil(g / 2) * 0.12 + wv * 0.002); ctx.translate(-L0.W / 2, -L0.ty - L0.th); }
        else if (ghostLay === 3) ctx.translate(g * L0.tw * 0.04, off * 0.7 + wv);
        else { const s = 1 + g * 0.18; ctx.translate(L0.W / 2, L0.ty + L0.th / 2); ctx.scale(s, s); ctx.translate(-L0.W / 2, -L0.ty - L0.th / 2); }
        if (ghostSk > 0.05) ctx.transform(1, 0, -ghostSk * 0.4, 1, 0, 0);
        const Pg = { ...P, ink: [P.p2, P.blu, P.grn, P.yel][g % 4] };
        for (let i = 0; i < n; i++) {
          if (ghostArt > 0.05 && ga < i * ghostArt * 0.06) continue;   // CONTOUR: entram letra a letra
          if (fade < 1 && i / n > fade) continue;
          drawGlyph(ctx, Pg, titleLetters[i], 0, 0, 0, t);
        }
        ctx.restore();
      }
    } else ghosts = 0;
    // 2ª tinta (desregistro da caixa) e a tinta principal
    const mr = misreg;
    for (let pass = mr > 0.5 ? 0 : 1; pass < 2; pass++) {
      const Pp = pass === 0 ? { ...P, ink: P.p2 } : P;
      if (pass === 0) { ctx.save(); ctx.translate(Math.cos(misregT) * mr, Math.sin(misregT) * mr); }
      if (flipping) {
        if (prevWord !== word) wordLetters(ctx, prevWord, OLD);
        for (let i = 0; i < Math.max(n, OLD.length); i++) {
          const p = clamp((fl - i * 0.035) / 0.36, 0, 1);
          const L = p < 0.5 ? OLD[i] : titleLetters[i]; if (!L) continue;
          ctx.save(); ctx.translate(0, L.y - L.h / 2); ctx.scale(1, Math.max(0.02, Math.abs(Math.cos(p * Math.PI)))); ctx.translate(0, -(L.y - L.h / 2));
          drawGlyph(ctx, Pp, L, 0, pass ? tStyle : 0, 0, t); ctx.restore();
        }
      } else {
        for (let i = 0; i < n; i++) {
          let a = 0, fr = 0; for (const s of shocks) { const v = shockAt(i, n, t, s); a += v; fr = Math.max(fr, s.frag * Math.abs(v)); }
          drawGlyph(ctx, Pp, titleLetters[i], a, pass ? tStyle : 0, pass ? fr : 0, t);
        }
      }
      if (pass === 0) ctx.restore();
    }
  }
  // o "05 anos" (letra cursiva creme com contorno), girando e orbitando com o baixo
  function drawBadge(ctx, P, t, dt) {
    const ax = L0.px + L0.pw * (L0.port ? 0.66 : 0.74), ay = L0.py + L0.th * 0.08, r = L0.th * 0.35 * orb;   // por cima da borda do quadro
    let tx = 0, ty = 0, a = orbAng;
    if (orbMode === 0) { tx = Math.cos(a) * r; ty = Math.sin(a) * r * 0.6; } else if (orbMode === 1) { tx = Math.sin(a) * r; ty = Math.sin(a * 2) * r * 0.4; }
    else if (orbMode === 2) { tx = Math.sin(a) * r * 1.4; } else if (orbMode === 3) { ty = -Math.abs(Math.sin(a)) * r; } else { const rr = r * (0.5 + 0.5 * Math.sin(a * 0.5)); tx = Math.cos(a) * rr; ty = Math.sin(a) * rr; }
    // mola (CONTOUR do baixo): o selo segue o alvo com elasticidade
    bvx += (orbK * orbK * (tx - bx) - 2 * orbK * 0.35 * bvx) * dt; bvy += (orbK * orbK * (ty - by) - 2 * orbK * 0.35 * bvy) * dt; bx += bvx * dt; by += bvy * dt;
    const jit = btrem > 0.02 ? btrem * 6 : 0, size = Math.min(L0.th * 0.68, L0.pw * 0.09);
    ctx.save(); ctx.translate(ax + bx + (R() - 0.5) * jit, ay + by + (R() - 0.5) * jit); ctx.rotate(-0.14 + Math.sin(orbAng * 0.5) * 0.25 * Math.min(1, orb) * orbDir);
    ctx.font = `${size}px ${SCRIPT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    const dk = dark(P);
    ctx.lineWidth = size * 0.16; ctx.strokeStyle = dk; ctx.strokeText('05 anos', size * 0.04, size * 0.06); ctx.fillStyle = dk; ctx.fillText('05 anos', size * 0.04, size * 0.06);
    ctx.lineWidth = size * 0.07; ctx.strokeText('05 anos', 0, 0); ctx.fillStyle = P.cream; ctx.fillText('05 anos', 0, 0);
    ctx.restore();
  }
  // a onda (forma do SHAPE do baixo)
  const wf = (x) => { const s = waveShape; if (s === 0) return Math.sin(x); if (s === 1) return (2 / Math.PI) * Math.asin(Math.sin(x)); if (s === 2) return Math.tanh(Math.sin(x) * 3); if (s === 3) return ((x / TAU) % 1 + 1) % 1 * 2 - 1; return Math.sin(x) * 0.6 + Math.sin(x * 2.3 + 1) * 0.4; };
  // o quadro (desenhado num canvas próprio, pra poder se partir em pedaços)
  const PC = mk(2, 2); let pctx = PC.getContext('2d'), grainPat = null;
  function panelContent(P, t, W, H, vis) {
    const g = pctx;
    g.fillStyle = P.cream; g.fillRect(0, 0, W, H);
    const A = waveA * (0.7 + 0.3 * persp) * (1 + (vis.persp || 0) * 0.5), ph = wavePh, trem = waveTrem;
    const poly = (pts) => { g.beginPath(); g.moveTo(pts[0][0] * W, pts[0][1] * H); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0] * W, pts[i][1] * H); g.closePath(); };
    // mancha verde (no alto)
    g.fillStyle = P.grn; g.beginPath(); g.moveTo(0.18 * W, 0); g.lineTo(0.92 * W, 0);
    for (let i = 0; i <= 24; i++) { const u = 1 - i / 24, x = (0.18 + 0.74 * u) * W, y = (0.2 + 0.05 * wf(u * 7 + ph * 0.6) * A + 0.06 * u) * H; g.lineTo(x, y); }
    g.closePath(); g.fill();
    // campo azul de curvas de nível (direita, em cima)
    g.save(); poly([[0.52, 0], [1, 0], [1, 0.7], [0.62, 0.42]]); g.clip();
    g.fillStyle = P.blu; g.fillRect(0, 0, W, H); g.strokeStyle = P.ink; g.lineWidth = Math.max(1, H * 0.0045);
    for (let k = 0; k < 26; k++) { g.beginPath(); for (let i = 0; i <= 40; i++) { const u = i / 40, y = (0.02 + k * 0.028 + 0.035 * wf(u * 9 + ph * waveDir + k * 0.25) * A * (0.4 + u)) * H + (trem > 0.02 ? (R() - 0.5) * trem * 3 : 0); const x = (0.5 + u * 0.52) * W; if (i) g.lineTo(x, y); else g.moveTo(x, y); } g.stroke(); }
    g.restore();
    // linhas onduladas verdes (embaixo, à esquerda)
    g.save(); poly([[0, 0.5], [0.62, 0.7], [0.45, 1], [0, 1]]); g.clip();
    g.fillStyle = P.grn; g.fillRect(0, 0, W, H); g.strokeStyle = P.ink; g.lineWidth = Math.max(1.2, H * 0.006);
    for (let k = 0; k < 18; k++) { g.beginPath(); for (let i = 0; i <= 40; i++) { const u = i / 40, y = (0.5 + k * 0.03 + 0.04 * wf(u * 7 - ph * waveDir + k * 0.18) * A) * H + (trem > 0.02 ? (R() - 0.5) * trem * 3 : 0), x = u * 0.66 * W; if (i) g.lineTo(x, y); else g.moveTo(x, y); } g.stroke(); }
    g.restore();
    // os teclados: amarelo (de cima à esquerda pra direita) e creme (de baixo pra direita)
    keyboard(g, W, H, P, [-0.05, 0.1], [1.05, 0.66], 0.3, NY, keysY, P.yel, t, vis);
    keyboard(g, W, H, P, [0.3, 1.12], [1.08, 0.5], 0.27, NC, keysC, P.cream, t, vis);
    // spray azul no teclado creme (o pontilhado do cartaz)
    g.save(); poly([[0.55, 1], [1, 0.62], [1, 1]]); g.clip(); g.globalAlpha = 0.9; g.drawImage(spray(P.blu), 0.55 * W, 0.6 * H, 0.45 * W, 0.4 * H); g.restore();
    g.save(); poly([[0.18, 0], [0.92, 0], [0.92, 0.26], [0.18, 0.2]]); g.clip(); g.globalAlpha = 0.55; g.drawImage(spray(P.grn), 0.2 * W, 0.14 * H, 0.7 * W, 0.14 * H); g.restore();
  }
  // um teclado em faixa diagonal: teclas perpendiculares à faixa, pretas em grupos de 2 e 3
  function keyboard(g, W, H, P, a, b, wid, N, press, col, t, vis) {
    const ax = a[0] * W, ay = a[1] * H, bx2 = b[0] * W, by2 = b[1] * H, L = Math.hypot(bx2 - ax, by2 - ay), ux = (bx2 - ax) / L, uy = (by2 - ay) / L, vx = -uy, vy = ux, hw = wid * H / 2;
    const kw = L / N, mag = vis.magnet || 0;
    g.lineWidth = Math.max(1, H * 0.004); g.strokeStyle = P.ink;
    for (let i = 0; i < N; i++) {
      const p = t - press[i], down = (p >= 0 && p < 0.45 ? 1 - p / 0.45 : 0) + (mag > 0.2 && (i + ((t * 4) | 0)) % 7 === 0 ? mag * 0.5 : 0);
      const s0 = i * kw, s1 = s0 + kw, sink = down * hw * 0.12;
      const x0 = ax + ux * s0 + vx * (-hw + sink), y0 = ay + uy * s0 + vy * (-hw + sink);
      g.beginPath(); g.moveTo(x0, y0); g.lineTo(ax + ux * s1 + vx * (-hw + sink), ay + uy * s1 + vy * (-hw + sink)); g.lineTo(ax + ux * s1 + vx * hw, ay + uy * s1 + vy * hw); g.lineTo(ax + ux * s0 + vx * hw, ay + uy * s0 + vy * hw); g.closePath();
      g.fillStyle = down > 0.05 ? P.p2 : col; g.fill(); g.stroke();
    }
    g.fillStyle = P.ink;
    for (let i = 1; i < N; i++) {
      const m = i % 7; if (m === 3 || m === 0) continue;   // grupos de 2 e 3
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
    // a moldura: fio escuro e recortes de ruído nas bordas
    const fa = t - fragT, fr = fa < fragLife ? Math.pow(1 - fa / fragLife, 2) * fragForce : 0;
    if (fr > 0.01 && fragN > 1) {   // partido em pedaços (a caixa), que voltam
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
    ctx.strokeStyle = P.ink; ctx.lineWidth = Math.max(2, Math.min(L0.W, L0.H) * 0.006); ctx.strokeRect(L0.px, L0.py, pw, ph);
    const sw = Math.max(18, pw * 0.07), sh = Math.max(5, ph * 0.018);
    for (let k = 0; k < 6; k++) { const x = L0.px + pw * (0.04 + k * 0.18); ctx.drawImage(speck, x, L0.py - sh / 2, sw, sh); ctx.drawImage(speck, x + pw * 0.06, L0.py + ph - sh / 2, sw, sh); }
    for (let k = 0; k < 4; k++) { const y = L0.py + ph * (0.08 + k * 0.26); ctx.save(); ctx.translate(L0.px, y); ctx.rotate(Math.PI / 2); ctx.drawImage(speck, 0, -sh / 2, sw, sh); ctx.restore(); ctx.save(); ctx.translate(L0.px + pw, y + ph * 0.1); ctx.rotate(Math.PI / 2); ctx.drawImage(speck, 0, -sh / 2, sw, sh); ctx.restore(); }
  }
  // FORTALEZA montada numa onda, dentro do quadro: cada letra pula com o kick, a onda sobe com o baixo
  function drawFortaleza(ctx, P, t) {
    const word = 'FORTALEZA';
    let w100 = 0; for (const ch of word) w100 += letterW(ctx, ch, 100);
    const target = L0.pw * (L0.port ? 0.86 : 0.56), size = Math.floor(Math.min(L0.ph * 0.3, target / (w100 / 100 * 1.1)));
    const x0 = L0.px + L0.pw * 0.05, yb = L0.py + L0.ph * 0.88, A = L0.ph * 0.05 * waveA, k = 1.6;
    ctx.font = `${size}px ${TITLE}`; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.lineJoin = 'round';
    let x = x0;
    for (let i = 0; i < 9; i++) {
      const cw = letterW(ctx, word[i], size) * 1.1, cx = x + cw / 2, u = (cx - x0) / target;
      const ph2 = u * k * TAU * 0.5 - wavePh * waveDir, y = yb + wf(ph2) * A, dydx = (wf(ph2 + 0.05) - wf(ph2 - 0.05)) / 0.1 * A * (k * Math.PI) / target;
      const j = t - fortJ[i], jump = j >= 0 && j < 0.5 ? Math.sin(j / 0.5 * Math.PI) * size * 0.4 * intensity : 0;
      ctx.save(); ctx.translate(cx, y - jump); ctx.rotate(Math.atan(dydx) * 0.8);
      const dk = dark(P);
      ctx.fillStyle = dk; ctx.fillText(word[i], size * 0.05 * persp, size * 0.05 * persp);
      ctx.lineWidth = size * 0.06; ctx.strokeStyle = dk; ctx.strokeText(word[i], 0, 0); ctx.fillStyle = P.yel; ctx.fillText(word[i], 0, 0);
      ctx.restore();
      x += cw;
    }
  }
  function drawBottom(ctx, P, t) {
    const bh = L0.bh, x = L0.bx, y = L0.by;
    if (bh < 10) return;
    const big = Math.min(bh * 0.62, L0.bw * (L0.port ? 0.11 : 0.075)), small = Math.max(10, Math.min(bh * 0.24, big * 0.42));
    const pulse = shocks.length ? Math.max(0, ...shocks.map((s) => { const k = t - s.t0; return k >= 0 && k < 0.25 ? (1 - k / 0.25) * s.v : 0; })) : 0;
    ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left'; ctx.fillStyle = P.ink;
    ctx.font = `${big}px ${TITLE}`; ctx.fillText('5 DE DEZEMBRO', x, y + big * 0.86);
    ctx.font = `${small}px ${TITLE}`; ctx.fillText(msg.toUpperCase(), x, y + big * 0.86 + small * 1.15, L0.bw * (L0.port ? 1 : 0.72));
    // 05.12, grande à direita (pulsa com o kick)
    if (!L0.port) { const s = big * 1.25 * (1 + pulse * 0.08); ctx.textAlign = 'right'; ctx.font = `${s}px ${TITLE}`; ctx.fillText('05.12', x + L0.bw, y + Math.min(bh * 0.95, s * 0.8)); }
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
      if (s.kind === 0) { ctx.arc(0, 0, r, 0, TAU); ctx.fillStyle = P.ink; ctx.fill(); ctx.fillStyle = P.yel; ctx.beginPath(); ctx.arc(0, 0, r * 0.35, 0, TAU); ctx.fill(); ctx.fillStyle = P.ink; ctx.beginPath(); ctx.arc(0, 0, r * 0.06, 0, TAU); ctx.fill(); }   // disco
      else if (s.kind === 1) { for (let i = 0; i < 10; i++) { const aa = i / 10 * TAU - Math.PI / 2, rr = i % 2 ? r * 0.45 : r; ctx.lineTo(Math.cos(aa) * rr, Math.sin(aa) * rr); } ctx.closePath(); ctx.fill(); ctx.stroke(); }   // estrela
      else if (s.kind === 2) { for (let i = 0; i < 24; i++) { const aa = i / 24 * TAU, rr = i % 2 ? r * 0.72 : r; ctx.lineTo(Math.cos(aa) * rr, Math.sin(aa) * rr); } ctx.closePath(); ctx.fill(); ctx.stroke(); }   // sol
      else if (s.kind === 3) { ctx.ellipse(-r * 0.25, r * 0.45, r * 0.38, r * 0.28, -0.4, 0, TAU); ctx.fill(); ctx.stroke(); ctx.fillStyle = P.ink; ctx.fillRect(r * 0.08, -r * 0.8, r * 0.1, r * 1.25); ctx.beginPath(); ctx.moveTo(r * 0.18, -r * 0.8); ctx.quadraticCurveTo(r * 0.8, -r * 0.5, r * 0.5, -r * 0.1); ctx.lineWidth = r * 0.1; ctx.stroke(); }   // nota
      else { ctx.moveTo(-r, 0); for (let i = 0; i <= 16; i++) { const u = i / 16; ctx.lineTo(-r + 2 * r * u, Math.sin(u * TAU * 1.5) * r * 0.25 - r * 0.2); } ctx.lineTo(r, r * 0.35); ctx.lineTo(-r, r * 0.35); ctx.closePath(); ctx.fill(); ctx.stroke(); }   // onda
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
    // a palavra (Auto: volta pra BENO quando o acorde para; com clock, na cabeça do compasso)
    chordLive = chordHeld(t);
    if (mode === 'auto' && word === 1 && !chordLive) { if (t - lastClockT < 2) pendingSwitch = true; else setWord(0); }
    if (palLife < 1e8 && t - palT > palLife) { palLife = 1e9; palPrev = pal; pal = 0; }
    // movimento
    waveA += (waveAT - waveA) * ex(4, dt); waveAT += (1 - waveAT) * ex(waveK, dt); wavePh += dt * (0.8 + waveA * 0.9) * (0.5 + 0.5 * intensity); waveTrem *= Math.exp(-dt * 0.6);
    orb *= Math.exp(-dt * waveK * 0.7); orbAng += dt * (1.4 + orb * 3) * orbDir; btrem *= Math.exp(-dt * 0.7); misreg *= Math.exp(-dt * 1.6);
    for (let i = shocks.length - 1; i >= 0; i--) if (t - shocks[i].t0 > shocks[i].life * 2.5 + 0.5) shocks.splice(i, 1);
    if (vis.frag > 0.05 && R() < vis.frag * dt * 10) hat(0.3 * vis.frag, { ...NEU });
    const pi = vis.hue > 0.2 ? (pal + 1 + Math.round(vis.hue * 2)) % PALS.length : vis.hue < -0.2 ? (pal + 3) % PALS.length : pal, P = PALS[pi];
    // quadro inteiro: LFO de posição, giro e escala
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
    // granulado da risografia por cima de tudo
    ctx.fillStyle = grainPat || (grainPat = ctx.createPattern(grain, 'repeat')); ctx.globalAlpha = 0.85 + Math.min(0.15, (vis.frag || 0) * 0.3); ctx.fillRect(0, 0, S.W, S.H); ctx.globalAlpha = 1;
  });
  reset();

  const state = () => {
    const parts = PT.reduce((n, p) => n + (p.on ? 1 : 0), 0), st = SC.reduce((n, s) => n + (s.on ? 1 : 0), 0);
    return { ...counts, word: WORDS[word], mode, chord: chordLive, palette: PALS[pal].name, style: tStyle, deform: dType, ghosts, wave: +waveA.toFixed(2), orb: +orb.toFixed(2), particles: parts, stickers: st, fragments: fragN, message: msg, fonts: fontsOK, intensity, persp, objects: parts + st + 40, quality: +S.quality.toFixed(2) };
  };
  return {
    hit, reset, canvas, state, clock,
    destroy: () => { S.destroy(); sprays.clear(); pats.clear(); metrics.clear(); },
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
