/* CENAS BAUHAUS DO INFINITO — 033 PORTAIS DO INFINITO · 034 TEAR INFINITO · 035 MODULADOR · FM Engine 2.0

   Três cenas independentes, mesma API das outras (js/bauhaus-scenes.js):
     const visual = createPortalTunnel(canvas);   // ou createInfiniteLoom(canvas) / createLightModulator(canvas)
     visual.hit('kick' | 'bass' | 'hat' | 'snare' | 'chord' | 'perc', força 0–1, ctx?);
     (ctx = knobs da pista que tocou, vindos do motor FM: COLOR, SHAPE, SWEEP, CONTOUR,
      DISTORTION, DECAY, PITCH, PAN, réplica de delay/reverb… Sem ctx: a cena original)
     visual.setSpeed(1.2);  visual.setPerspective(1.5);  visual.setBpm(124);
     visual.reset();  visual.destroy();

   Direção de arte: Bauhaus — só cores chapadas (vermelho, azul, amarelo, preto, creme), cada
   face uma cor sólida, sem degradê, neon ou brilho. O tema das três é o INFINITO: um corredor
   de portais que nunca acaba, um tecido que se tece até o horizonte, uma escultura cinética
   repetida num campo sem fim. Tudo pré-alocado; só desenha a aba aberta; destroy() solta tudo. */
import {
  HEX, NAMES, TONE, shade, clamp, now, easeOut, easeBack, visibleOn, NEU, PR, st5, ANC, VIS, FIGS, MATS, pickC, makeWipe,
  figProjector, createStage, makeCam, lookAt, toCam, QX, QY, QZ, fillPoly, drawBox, drawSphere, depthOf, drawCylinder, drawCrystal, drawLine3,
} from './bauhaus-scenes.js';

const RND = () => Math.random();
const QQ = [QX, QY, QZ];
// quadrilátero 3D sólido (recortado no plano perto)
function quad(S, C, x0, y0, z0, x1, y1, z1, x2, y2, z2, x3, y3, z3, col) {
  toCam(C, x0, y0, z0, QQ, 0); toCam(C, x1, y1, z1, QQ, 1); toCam(C, x2, y2, z2, QQ, 2); toCam(C, x3, y3, z3, QQ, 3);
  fillPoly(S, C, 4, col);
}
// rotação completa: giro em Y · inclinação em X · rolagem em Z (colunas = eixos locais no mundo)
function rotM(M, yaw, tilt, roll) {
  const cy = Math.cos(yaw), sy = Math.sin(yaw), ct = Math.cos(tilt), st = Math.sin(tilt), cr = Math.cos(roll), sr = Math.sin(roll);
  M[0] = cy * cr + sy * st * sr; M[1] = -cy * sr + sy * st * cr; M[2] = sy * ct;
  M[3] = ct * sr; M[4] = ct * cr; M[5] = -st;
  M[6] = -sy * cr + cy * st * sr; M[7] = sy * sr + cy * st * cr; M[8] = cy * ct;
  return M;
}
// caixa com qualquer orientação; o tom de cada face vem da direção dela no mundo
// (de cima = luz, de frente = meio, de lado / de baixo = sombra) — igual às caixas das outras cenas
const BV = [new Float32Array(8), new Float32Array(8), new Float32Array(8)];
const FACES = [[0, 1, 2, 3], [5, 4, 7, 6], [4, 0, 3, 7], [1, 5, 6, 2], [3, 2, 6, 7], [4, 5, 1, 0]];
const FN = [[2, -1], [2, 1], [0, -1], [0, 1], [1, 1], [1, -1]]; // normal local de cada face: (eixo, sinal)
function boxM(S, C, x, y, z, hw, hh, hd, M, ci) {
  for (let i = 0; i < 8; i++) {
    const lx = (i & 1) ^ ((i >> 1) & 1) ? hw : -hw, ly = i & 2 ? hh : -hh, lz = i & 4 ? hd : -hd;
    toCam(C, x + M[0] * lx + M[1] * ly + M[2] * lz, y + M[3] * lx + M[4] * ly + M[5] * lz, z + M[6] * lx + M[7] * ly + M[8] * lz, BV, i);
  }
  let mx = 0, my = 0, mz = 0;
  for (let i = 0; i < 8; i++) { mx += BV[0][i]; my += BV[1][i]; mz += BV[2][i]; }
  mx /= 8; my /= 8; mz /= 8;
  if (mz < C.near - Math.max(hw, hh, hd) * 2) return; // inteira atrás da câmera
  const T = TONE[ci];
  for (let f = 0; f < 6; f++) {
    const q = FACES[f], a = q[0], b = q[1], d = q[3];
    const ux = BV[0][b] - BV[0][a], uy = BV[1][b] - BV[1][a], uz = BV[2][b] - BV[2][a];
    const wx = BV[0][d] - BV[0][a], wy = BV[1][d] - BV[1][a], wz = BV[2][d] - BV[2][a];
    let nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx;
    if (nx * (BV[0][a] - mx) + ny * (BV[1][a] - my) + nz * (BV[2][a] - mz) < 0) { nx = -nx; ny = -ny; nz = -nz; }
    if (nx * BV[0][a] + ny * BV[1][a] + nz * BV[2][a] >= 0) continue;
    const ax = FN[f][0], sg = FN[f][1], wnx = M[ax] * sg, wny = M[3 + ax] * sg, wnz = M[6 + ax] * sg;
    const tone = wny > 0.55 ? 0 : wny < -0.55 ? 2 : Math.abs(wnz) >= Math.abs(wnx) ? 1 : 2;
    for (let k = 0; k < 4; k++) { QX[k] = BV[0][q[k]]; QY[k] = BV[1][q[k]]; QZ[k] = BV[2][q[k]]; }
    fillPoly(S, C, 4, T[tone]);
  }
}
// rolagem da câmera (gira a imagem em torno do olhar)
function rollCam(C, a) {
  if (!a) return;
  const c = Math.cos(a), s = Math.sin(a);
  const rx = C.rx * c + C.ux * s, ry = C.ry * c + C.uy * s, rz = C.rz * c + C.uz * s;
  const ux = -C.rx * s + C.ux * c, uy = -C.ry * s + C.uy * c, uz = -C.rz * s + C.uz * c;
  C.rx = rx; C.ry = ry; C.rz = rz; C.ux = ux; C.uy = uy; C.uz = uz;
}
// altura elástica (CONTOUR): 0 = passa um pouco e volta; alto = mola
const elastic = (k, e) => (e < 0.05 ? easeBack(k) : k >= 1 ? 1 : 1 - (1 - k) * (1 - k) * Math.cos(k * Math.PI * (1 + 3 * e)));
// polilinha 3D (n pontos já calculados por quem chama)
const PL = [new Float32Array(16), new Float32Array(16), new Float32Array(16)];
function polyline(S, C, n, col, w) {
  const ctx = S.ctx; let started = false;
  ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const z = PL[2][i]; if (z < C.near) { started = false; continue; }
    const sx = S.cx + (C.f * PL[0][i]) / z, sy = S.cy - (C.f * PL[1][i]) / z;
    if (started) ctx.lineTo(sx, sy); else { ctx.moveTo(sx, sy); started = true; }
  }
  ctx.stroke();
}

// ---------- peças pequenas (HAT, estilhaços): cubo, esfera, placa, agulha, cristal ----------
// modos: 0 explosão (gravidade), 1 chuva, 2 órbita, 3 vórtice (o raio fecha), 4 voo
function makePieces(MAX) {
  const P = Array.from({ length: MAX }, () => ({ on: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s: 0.1, c: 0, born: 0, life: 1, rot: 0, w: 0, kind: 0, mode: 0, asp: 1, ox: 0, oy: 0, oz: 0, ang: 0, rad: 0, vib: 0, jit: 0, pl: 0, g: 1 }));
  let next = 0;
  function add(t) {
    const p = P[next]; next = (next + 1) % MAX;
    p.on = true; p.born = t; p.vib = 0; p.jit = 0; p.mode = 0; p.kind = 0; p.asp = 1; p.pl = 0; p.g = 1; p.vx = p.vy = p.vz = 0; p.rot = Math.random() * 6; p.w = (Math.random() - 0.5) * 12;
    return p;
  }
  function step(p, dt, floor, grav) {
    if (p.mode === 2 || p.mode === 3) {
      p.ang += p.w * dt;
      if (p.mode === 3) p.rad = Math.max(0.3, p.rad - dt * 0.8);
      p.ox += p.vx * dt; p.oy += p.vy * dt; p.oz += p.vz * dt;
      const ca = Math.cos(p.ang) * p.rad, sa = Math.sin(p.ang) * p.rad;
      if (p.pl) { p.x = p.ox + ca; p.y = p.oy + sa; p.z = p.oz; } else { p.x = p.ox + ca; p.z = p.oz + sa; p.y = p.oy; }
      p.rot += dt * 3;
      return;
    }
    p.vy -= (p.mode === 1 ? 3 : p.mode === 4 ? 1.5 : grav * p.g) * dt;
    p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.rot += p.w * dt;
    const fy = typeof floor === "function" ? floor(p.x, p.z) : floor;
    if (p.y < fy + p.s) { p.y = fy + p.s; p.vy *= -0.35; p.vx *= 0.7; p.vz *= 0.7; }
  }
  function draw(S, C, p, t, bgName) {
    const a = t - p.born, k = 1 - Math.max(0, (a - p.life * 0.6) / (p.life * 0.4));
    const s = p.s * k, col = visibleOn(p.c, bgName);
    const jx = p.vib > 0.05 ? (Math.random() - 0.5) * p.vib * s * 1.5 : 0;
    const rot = p.rot + (p.jit > 0.05 ? (Math.random() - 0.5) * p.jit * 2 : 0);
    if (p.kind === 1) drawSphere(S, C, p.x + jx, p.y, p.z, s, col);
    else if (p.kind === 2) drawBox(S, C, p.x + jx, p.y, p.z, s * 1.5 * p.asp, s * 0.22, s * 1.5, rot, col);
    else if (p.kind === 3) drawBox(S, C, p.x + jx, p.y, p.z, s * 0.22, s * 2 * p.asp, s * 0.22, rot, col);
    else if (p.kind === 4) drawCrystal(S, C, p.x + jx, p.y, p.z, s * p.asp, rot, col);
    else drawBox(S, C, p.x + jx, p.y, p.z, s, s * (p.asp > 1.05 ? p.asp : 1), s, rot, col);
  }
  const count = () => P.reduce((n, p) => n + (p.on ? 1 : 0), 0);
  const clear = () => { for (const p of P) p.on = false; };
  return { P, add, step, draw, count, clear };
}
// a direção de um estilhaço (SWEEP de quem quebra): 0 todas, 1 pros lados, 2 pra câmera, 3 cai, 4 em leque
function shardVel(p, dir, sp, sx, sy) {
  p.vx = (Math.random() - 0.5) * sp; p.vy = Math.random() * sp; p.vz = (Math.random() - 0.5) * sp;
  if (dir === 1) p.vx = (sx || 1) * sp * 1.4;
  else if (dir === 2) p.vz = -sp * 2;
  else if (dir === 3) p.vy = -sp;
  else if (dir === 4) { const a = Math.atan2(sy || 0.01, sx || 0.01) + (Math.random() - 0.5) * 0.6; p.vx = Math.cos(a) * sp * 1.3; p.vy = Math.sin(a) * sp * 1.3; }
}
// ambiente (COLOR da caixa): qualquer (original), claros, escuros, invertido, em sequência
function pickEnv(org, cur, n, light, dark) {
  if (org === 4) return (cur + 1) % n;
  const pool = org === 1 ? light : org === 2 ? dark : null;
  let e;
  if (pool) { do e = pool[(Math.random() * pool.length) | 0]; while (e === cur && pool.length > 1); }
  else { e = (Math.random() * (n - 1)) | 0; if (e >= cur) e++; }
  return e;
}
const rowHash = (k) => { let h = (k * 2654435761) >>> 0; return () => ((h = (h * 1103515245 + 12345) >>> 0) / 4294967296); };

// =====================================================================================
// 033 — PORTAIS DO INFINITO
// Um corredor de portais (quadrados, círculos, triângulos, arcos) que nunca acaba; lá no
// fim, um disco sólido visto através de todos eles. A câmera anda sempre pra frente.
// - KICK  a câmera atravessa um portal (impacto); os portais à frente se expandem e voltam
//         (reconstrução) e lá no fundo alguns encolhem e voltam já outros.
//         COLOR material · SHAPE o que nasce (quadrado, círculo, triângulo, arco, portal duplo)
//         · SWEEP giro em espiral e deslocamento · CONTOUR mola da travessia e dos portais ·
//         DISTORTION losango impossível e barras quebradas · DECAY travessia curta → longa
// - BASS  rotação, profundidade e órbita: o túnel gira (COLOR sentido · CONTOUR rígido 1/8
//         de volta → giro solto), SHAPE curva o túnel, SWEEP a câmera sai do eixo e orbita,
//         DISTORTION os portais balançam, DECAY quanto dura
// - HAT   micropartículas voando pelos portais. COLOR tipo · SHAPE angulosidade · SWEEP
//         explosão/chuva/anel/vórtice/voo · CONTOUR dispersão · DECAY vida · DIST tremor
// - SNARE o ambiente muda de cor (fundo, chão, disco) e o portal mais perto se estilhaça
//         (e se reconstrói). COLOR organização · SHAPE quantos · SWEEP direção · CONTOUR
//         força (todas as barras) · DECAY volta do ambiente e reconstrução
// - CHORD multiplicação: cada portal ganha portais dentro dele, e reorganização coletiva.
//         COLOR alinhamento · SHAPE proporções · SWEEP giro dos de dentro, onda e porta
//         girando · CONTOUR articulação → barras se afastam → desmontagem · DECAY duração
// - PERC  figuras andando pelo chão do corredor
// =====================================================================================
export function createPortalTunnel(canvas) {
  const C = makeCam();
  let speed = 1, persp = 1, bpm = null;
  const ENV = [ // fundo, chão, disco do fim
    ["cream", "black", "red"], ["blue", "cream", "yellow"], ["black", "red", "cream"], ["yellow", "blue", "red"],
    ["red", "cream", "black"], ["cream", "blue", "yellow"], ["black", "yellow", "blue"],
  ];
  const ENV_LIGHT = [0, 3, 5], ENV_DARK = [1, 2, 6];
  const GAP = 6, FAR = 126, AY = 3.4, HW = 3.9, HH = 3.4, TH = 0.46, DEP = 0.7, MAXG = 30, MAXP = 240;
  const G = Array.from({ length: MAXG }, () => ({
    on: false, k: 0, z: 0, kind: 0, baseKind: 0, c: 0, baseC: 0, hw: HW, hh: HH, hwT: HW, hhT: HH, roll: 0, rollT: 0,
    t0: -9, el: 0, mt: -9, nextKind: 0, nextC: 0, skew: 0, broken: 0, fixT: -9, nest: 0, nestT: -9, nestSpin: 0,
    gap: 0, bT: -9, bA: 0, bW: 0, bK: 3.2, life: 1e9, built: -9, flipT: -9, acc: -1, ox: 0, oxT: 0,
  }));
  const pcs = makePieces(MAXP);
  let camZ = 0, baseZ = 0, camOff = 0, camVel = 0, surge = 0, sprK = 14, sprZ = 1, boost = 0, gNext = 0;
  let roll = 0, rollT = 0, rollV = 0, rollVK = 0.8, bend = 0, bendT = 0, bendK = 0.15, orb = 0, orbT = 0, sway = 0;
  let wave = 0, waveK = 0.5, gapK = 1.1, nestLife = 1e9, dolly = 0, dollyK = 2.2, rollE = 5, posS = 0, envI = 0, envSwap = false, envT = -9, envLife = 1e9;
  let counts, figs, lastBuilt = null, fixK = 1.6, lfoHue = 0, lfoMag = 0, lfoArt = 0; // LFO: cor, magnetismo, articulação
  const wipe = makeWipe();
  const focus = { x: 0, y: 0, r: 0, W: 1, H: 1 };                  // o disco do fim do túnel na tela (px)
  let t0 = now();

  const pathX = (z) => bend * 11 * Math.sin(clamp((z - camZ) / 90, 0, 1) * 1.5);
  function freeG() { for (const g of G) if (!g.on) return g; return null; }
  function makeGate(k) {
    const g = freeG(); if (!g) return;
    const h = rowHash(k + 7), r = h();
    g.on = true; g.k = k; g.z = k * GAP;
    g.baseKind = g.kind = r < 0.68 ? 0 : r < 0.84 ? 1 : 3;           // quase todos quadrados; alguns círculos e arcos
    g.baseC = g.c = (h() * 5) | 0;
    g.hw = g.hwT = HW * (0.92 + h() * 0.16); g.hh = g.hhT = HH;
    g.roll = g.rollT = 0; g.t0 = -9; g.el = 0; g.mt = -9; g.skew = 0; g.broken = 0; g.fixT = -9;
    g.nest = 0; g.nestT = -9; g.nestSpin = 0; g.gap = 0; g.bA = 0; g.life = 1e9; g.built = -9; g.flipT = -9; g.ox = g.oxT = 0;
    g.acc = h() < 0.22 ? (h() * 5) | 0 : -1;
  }
  function reset() {
    t0 = now();
    for (const g of G) g.on = false;
    pcs.clear();
    camZ = 0; baseZ = 0; camOff = 0; camVel = 0; surge = 0; sprK = 14; sprZ = 1; boost = 0;
    roll = 0; rollT = 0; rollV = 0; rollVK = 0.8; bend = 0; bendT = 0; bendK = 0.15; orb = 0; orbT = 0; sway = 0;
    wave = 0; waveK = 0.5; gapK = 1.1; nestLife = 1e9; dolly = 0; dollyK = 2.2; rollE = 5; posS = 0; envI = 0; envSwap = false; envT = -9; envLife = 1e9; fixK = 1.6; lastBuilt = null;
    counts = { kicks: 0, crossings: 0, rebuilds: 0, breaks: 0, basses: 0, piecesSent: 0, snares: 0, shatters: 0, chords: 0, nests: 0, flips: 0, percs: 0, echoes: 0, decons: 0 };
    if (figs) figs.clear(); else figs = FIGS() ? FIGS().swarm({ max: 24, size: 0.5 }) : null;
    gNext = 1;
    while (gNext * GAP < camZ + FAR) makeGate(gNext++);
  }
  const ahead = (a, b) => G.filter((g) => g.on && g.z - camZ > a && g.z - camZ < b);

  // ---------- instrumentos ----------
  function kick(v, c) {
    const t = now(), mat = MATS[st5(c.color)], arch = st5(c.shape);
    surge += GAP * (0.5 + 0.5 * v); counts.crossings++;
    sprK = ANC(c.decay, [70, 32, 14, 6, 2.6]);                 // DECAY: atravessa num estalo → plana longo
    sprZ = ANC(c.contour, [1, 0.7, 0.45, 0.28, 0.14]);         // CONTOUR: mola (passa do ponto e volta)
    for (const g of ahead(2, 72)) {
      const near = clamp(1 - (g.z - camZ) / 72, 0, 1);
      g.bT = t; g.bA = (0.12 + 0.22 * v) * (0.4 + 0.6 * near) * (1 + c.contour);   // expansão → reconstrução
      g.bW = c.contour * 16; g.bK = ANC(c.decay, [9, 5, 3.2, 1.8, 1]);
      if (c.sweep > 0.05) { g.rollT += (g.k % 2 ? 1 : -1) * c.sweep * 0.6; g.oxT = (Math.random() - 0.5) * 3 * c.sweep; } // SWEEP
      if (c.dist > 0.05) {                                                                                                  // DISTORTION
        g.skew = Math.max(g.skew, c.dist * (0.4 + 0.6 * Math.random()));
        if (Math.random() < c.dist * 0.3) { g.broken |= 1 << ((Math.random() * 4) | 0); g.fixT = t + 1.5 + Math.random() * 2; counts.breaks++; }
      }
    }
    // reconstrução lá na frente: encolhem e voltam como outros (SHAPE: o que nasce · COLOR: material)
    const far = ahead(26, FAR - 10).filter((g) => g.mt < 0);
    const n = Math.min(far.length, 1 + Math.round(2 * v)), life = ANC(c.decay, [1.2, 3, 1e9, 1e9, 1e9]);
    lastBuilt = null;
    for (let i = 0; i < n; i++) {
      const g = far.splice((Math.random() * far.length) | 0, 1)[0];
      g.mt = t; g.nextKind = arch || (Math.random() < 0.7 ? 0 : Math.random() < 0.5 ? 1 : 3);
      g.nextC = mat ? pickC(RND, mat) : (g.c + 1 + ((Math.random() * 4) | 0)) % 5;
      g.el = c.contour; g.built = t; g.life = life; g.oxT += (c.pan || 0) * 2; g.hhT = HH * (1 + (c.pitch || 0) * 0.25);
      counts.rebuilds++; lastBuilt = g;
    }
    counts.kicks++;
  }
  function bass(v, c) {
    const dir = c.color > 0.5 ? -1 : 1;                                        // COLOR: sentido do giro
    rollT += dir * (Math.PI / 4) * (0.5 + 0.5 * v) * (1 - c.contour);         // CONTOUR 0: 1/8 de volta, rígido
    rollV += dir * (0.6 + 1.4 * v) * c.contour;                                // CONTOUR alto: gira solto
    rollVK = ANC(c.decay, [3, 1.6, 0.8, 0.4, 0.2]);
    bendT = dir * c.shape;                                                     // SHAPE: o túnel faz curva
    orbT = c.sweep;                                                            // SWEEP: a câmera sai do eixo e orbita
    sway = Math.max(sway, c.dist);                                             // DISTORTION: os portais balançam
    bendK = ANC(c.decay, [1.2, 0.5, 0.15, 0.05, 0.01]);                        // DECAY: quanto a curva e a órbita duram,
    rollE = ANC(c.decay, [14, 8, 5, 2.6, 1.3]); dollyK = ANC(c.decay, [7, 4, 2.2, 1.1, 0.5]); // a velocidade do giro e o fôlego da perspectiva
    dolly = Math.min(0.6, dolly + 0.15 + 0.2 * v);                             // profundidade: a perspectiva respira
    boost = Math.min(2, boost + 0.2 + 0.4 * v);
    counts.basses++;
  }
  function hat(v, c) {
    const t = now(), n = 3 + Math.round(12 * v), kind = st5(c.color), mode = st5(c.sweep), life = ANC(c.decay, [0.35, 0.6, 1, 2, 4]);
    const disp = 1 + c.contour * 1.2, src = ahead(4, 44);
    for (let i = 0; i < n; i++) {
      const g = src.length ? src[(Math.random() * src.length) | 0] : null, gz = g ? g.z : camZ + 14, cx = pathX(gz);
      const a = Math.random() * 6.283, p = pcs.add(t);
      p.kind = kind; p.mode = mode; p.life = life * (0.7 + Math.random() * 0.6); p.asp = 1 + c.shape * 1.5; p.vib = c.contour; p.jit = c.dist;
      p.x = cx + Math.cos(a) * 3.6 + (c.pan || 0) * 3; p.y = AY + Math.sin(a) * 3.1; p.z = gz; p.c = g ? g.c : (Math.random() * 5) | 0;
      p.vx = (Math.random() - 0.5) * 4 * (0.6 + v) * disp; p.vy = (Math.random() - 0.2) * 4 * (0.5 + v) * disp; p.vz = (Math.random() - 0.5) * 4 * disp;
      if (mode === 1) { p.y = AY + 4 + Math.random() * 3; p.vy = -2 - Math.random() * 2; p.vx *= 0.2; p.vz *= 0.2; }                 // chuva
      else if (mode === 2 || mode === 3) {                                                                                           // anel no portal · vórtice
        p.pl = 1; p.ox = cx; p.oy = AY; p.oz = gz; p.ang = a; p.rad = (mode === 2 ? 3.3 : 3.6) * (0.85 + Math.random() * 0.3 * disp); p.w = (mode === 2 ? 2 : 1.4) + 3 * v;
        p.vx = 0; p.vy = 0; p.vz = mode === 3 ? -(4 + 5 * v) : 0;
      } else if (mode === 4) { p.vz = -(10 + 8 * v); p.vy = (Math.random() - 0.5) * 2; }                                              // voa pra câmera
      p.s = (0.08 + Math.random() * 0.16 * (0.6 + v)) * (1 + (c.pitch || 0) * 0.4);
    }
    counts.piecesSent += n;
  }
  // um portal se estilhaça: cada barra quebrada solta estilhaços na cor dele
  function shatter(g, mask, dir, force, v, t) {
    const cx = pathX(g.z) + g.ox;
    for (let b = 0; b < 4; b++) {
      if (!(mask & (1 << b))) continue;
      const bx = b === 2 ? -g.hw : b === 3 ? g.hw : 0, by = b === 0 ? g.hh : b === 1 ? -g.hh : 0;
      for (let j = 0; j < 3 + Math.round(3 * v); j++) {
        const p = pcs.add(t);
        p.life = 0.8 + Math.random() * 0.8; p.c = g.c;
        p.x = cx + bx + (b < 2 ? (Math.random() - 0.5) * g.hw * 2 : 0); p.y = AY + by + (b >= 2 ? (Math.random() - 0.5) * g.hh * 2 : 0); p.z = g.z;
        shardVel(p, dir, (2 + Math.random() * 4) * force, Math.sign(bx || (Math.random() - 0.5)), by || bx);
        p.s = 0.12 + Math.random() * 0.2; p.asp = 1.6;
      }
      counts.piecesSent += 3;
    }
  }
  function snare(v, c) {
    const t = now();
    envI = pickEnv(st5(c.color), envI, ENV.length, ENV_LIGHT, ENV_DARK); envSwap = st5(c.color) === 3 ? !envSwap : false;
    envT = t; envLife = ANC(c.decay, [0.35, 0.9, 1e9, 1e9, 1e9]);           // DECAY curto: o ambiente volta ao primeiro
    fixK = ANC(c.decay, [0.4, 0.8, 1.6, 3, 6]);                               // … e o portal se refaz mais cedo
    const list = ahead(5, 40).sort((a, b) => a.z - b.z), n = Math.min(list.length, 1 + Math.round(c.shape * 4)), dir = st5(c.sweep), force = 0.7 + c.contour * 1.5;
    for (let i = 0; i < n; i++) {
      const g = list[i];
      const mask = c.contour > 0.5 ? 15 : (1 << ((Math.random() * 4) | 0)) | (Math.random() < 0.5 ? 1 << ((Math.random() * 4) | 0) : 0);
      shatter(g, mask & ~g.broken, dir, force, v, t);
      g.broken |= mask; g.fixT = t + fixK * (0.8 + Math.random() * 0.4);
      counts.shatters++;
    }
    if (c.dist > 0.05) for (const g of ahead(0, 90)) g.skew = Math.max(g.skew, c.dist * (0.6 + Math.random() * 0.6)); // DISTORTION
    counts.snares++;
  }
  function chord(v, c) {
    const t = now(), list = ahead(1, 84), lay = st5(c.color), cfg = st5(c.shape), nn = 1 + Math.round(2 * v);
    nestLife = ANC(c.decay, [0.5, 1.2, 3, 8, 1e9]);
    list.forEach((g, i) => {
      g.nest = Math.max(g.nest, nn); g.nestT = t; counts.nests++;                                     // multiplicação
      if (lay === 1) g.rollT = 0; else if (lay === 2) g.rollT = Math.PI / 4; else if (lay === 3) g.rollT = i % 2 ? 0.3 : -0.3; else if (lay === 4) g.rollT = i * 0.18; // COLOR: alinhamento
      if (cfg === 1) { g.hwT = 5.2; g.hhT = 2.5; } else if (cfg === 2) { g.hwT = 2.3; g.hhT = 4.6; } else if (cfg === 3) { g.hwT = g.hhT = 3.5; } else if (cfg === 4) { g.hwT = i % 2 ? 5 : 2.4; g.hhT = i % 2 ? 2.6 : 4.4; } // SHAPE
      g.nestSpin = (i % 2 ? 1 : -1) * c.sweep * 2.2;                                                  // SWEEP: os de dentro giram
      g.gap = Math.max(g.gap, c.contour * 1.2);                                                       // CONTOUR: articulação
      if (c.dist > 0.05) g.skew = Math.max(g.skew, c.dist);
    });
    wave = Math.max(wave, Math.max(0, c.sweep - 0.3) * 1.6);
    if (c.sweep > 0.8) { const cand = list.filter((g) => g.flipT < 0); for (let i = 0; i < Math.min(3, cand.length); i++) { cand[i * 2 % cand.length].flipT = t; counts.flips++; } }
    gapK = ANC(c.decay, [3, 1.8, 1.1, 0.5, 0.2]); waveK = ANC(c.decay, [1.5, 0.9, 0.5, 0.25, 0.1]);
    if (c.contour > 0.85) for (const g of list.slice(0, 3)) { shatter(g, 15 & ~g.broken, 4, 1.4, v, t); g.broken = 15; g.fixT = t + 2.5; }
    counts.chords++;
  }
  function perc(v, c) {
    if (!figs) return;
    const z = camZ + 8 + Math.random() * 24, side = Math.random() < 0.5 ? -1 : 1;
    figs.spawn(c, { x: pathX(z) + side * (0.8 + Math.random() * 2.4) + (c.pan || 0) * 2, y: 0, z, dir: -side, vz: (Math.random() - 0.5) * 0.4 }, now());
    counts.percs++;
  }
  function echo(type, v, c) {
    counts.echoes++;
    const t = now();
    if (type === "kick") {
      const o = lastBuilt; if (!o || !o.on) return;
      const z = c.echo === "reverb" ? camZ + FAR - 8 - c.replica * GAP : o.z + c.replica * GAP * 2;
      const g = G.find((q) => q.on && Math.abs(q.z - z) < GAP / 2 && q.mt < 0); if (!g) return;
      g.mt = t; g.nextKind = o.nextKind; g.nextC = o.nextC; g.el = o.el; g.built = t; g.life = o.life;
    } else if (type === "hat") hat(v * 0.6, c);
    else if (type === "snare") { const l = ahead(6, 40).filter((g) => !g.broken); if (l.length) { const g = l[0], m = 1 << ((Math.random() * 4) | 0); shatter(g, m, st5(c.sweep), 0.8, v * 0.5, t); g.broken |= m; g.fixT = t + fixK; } }
    else if (type === "bass") rollV += (c.color > 0.5 ? -1 : 1) * 0.2 * v;
    else if (type === "chord") wave = Math.max(wave, 0.25 * v);
    else if (type === "perc") perc(v, c);
  }
  function hit(type, amount = 1, ctx) {
    const v = clamp(Number.isFinite(+amount) ? +amount : 1, 0, 1);
    const c = ctx || { ...PR(type), v };
    if (c.replica) return echo(type, v, c);
    if (type === "kick") kick(v, c); else if (type === "bass") bass(v, c); else if (type === "hat") hat(v, c); else if (type === "snare") snare(v, c);
    else if (type === "chord") chord(v, c); else if (type === "perc") perc(v, c);
  }

  // ---------- desenho de um portal ----------
  const BM = new Float32Array(9);
  let S = null;
  function bar(cx, cy, z, cr, sr, cyw, syw, u, v, hl, ang, th, yaw, rl, col) {
    if (hl <= 0.01) return;
    const ru = u * cr - v * sr, rv = u * sr + v * cr;
    rotM(BM, yaw, 0, rl + ang);
    boxM(S, C, cx + ru * cyw, cy + rv, z - ru * syw, hl, th / 2, DEP / 2, BM, col);
  }
  function frame(cx, cy, z, hw, hh, rl, yaw, kind, col, broken, gap, skew, th, segN) {
    const cr = Math.cos(rl), sr = Math.sin(rl), cyw = Math.cos(yaw), syw = Math.sin(yaw), g1 = 1 + gap * 0.22, sh = skew * 0.42;
    const B = (u, v, hl, ang) => bar(cx, cy, z, cr, sr, cyw, syw, u, v, hl, ang, th, yaw, rl, col);
    if (kind === 0 || kind === 4) {
      const bx = hw - th / 2, by = hh - th / 2, pa = Math.PI / 2 - Math.atan(sh), pl = (by - th / 2) * Math.sqrt(1 + sh * sh);
      if (!(broken & 1)) B(sh * by, by * g1, hw, 0);
      if (!(broken & 2)) B(-sh * by, -by * g1, hw, 0);
      if (!(broken & 4)) B(-bx * g1, 0, pl, pa);
      if (!(broken & 8)) B(bx * g1, 0, pl, pa);
    } else if (kind === 1) {
      const rx = (hw - th / 2) * g1, ry = (hh - th / 2) * g1;
      for (let j = 0; j < segN; j++) {
        if (broken & (1 << ((j * 4 / segN) | 0))) continue;
        const a0 = (j / segN) * 6.2832, a1 = ((j + 1) / segN) * 6.2832;
        let x0 = rx * Math.cos(a0), y0 = ry * Math.sin(a0), x1 = rx * Math.cos(a1), y1 = ry * Math.sin(a1);
        x0 += sh * y0; x1 += sh * y1;
        B((x0 + x1) / 2, (y0 + y1) / 2, Math.hypot(x1 - x0, y1 - y0) / 2 + th * 0.3, Math.atan2(y1 - y0, x1 - x0));
      }
    } else if (kind === 2) {
      const P = [[0, hh - th * 0.6], [hw - th / 2, -hh + th / 2], [-hw + th / 2, -hh + th / 2]];
      for (let j = 0; j < 3; j++) {
        if (broken & (1 << j)) continue;
        const a = P[j], b = P[(j + 1) % 3];
        const x0 = a[0] + sh * a[1], x1 = b[0] + sh * b[1], mx = (x0 + x1) / 2, my = (a[1] + b[1]) / 2;
        B(mx * g1, my * g1 + (g1 - 1) * hh * 0.2, Math.hypot(x1 - x0, b[1] - a[1]) / 2 + th * 0.35, Math.atan2(b[1] - a[1], x1 - x0));
      }
    } else {
      const rx = hw - th / 2, ca = Math.max(-hh * 0.3, hh - rx - th / 2), pa = Math.PI / 2 - Math.atan(sh);
      const ph = (ca + hh) / 2;
      if (!(broken & 4)) B(-rx * g1 + sh * (ca - ph), (ca - ph), ph * Math.sqrt(1 + sh * sh), pa);
      if (!(broken & 8)) B(rx * g1 + sh * (ca - ph), (ca - ph), ph * Math.sqrt(1 + sh * sh), pa);
      if (!(broken & 1)) {
        const N = Math.max(4, segN >> 1);
        for (let j = 0; j < N; j++) {
          const a0 = (j / N) * Math.PI, a1 = ((j + 1) / N) * Math.PI;
          const y0 = ca + rx * Math.sin(a0) * g1, y1 = ca + rx * Math.sin(a1) * g1;
          const x0 = rx * Math.cos(a0) * g1 + sh * y0, x1 = rx * Math.cos(a1) * g1 + sh * y1;
          B((x0 + x1) / 2, (y0 + y1) / 2, Math.hypot(x1 - x0, y1 - y0) / 2 + th * 0.3, Math.atan2(y1 - y0, x1 - x0));
        }
      }
    }
  }
  function drawGate(g, t, T, bgName, hscale, geo) {
    const dz = g.z - camZ;
    if (dz < -1 || dz > FAR + 4) return;
    let grow = clamp((FAR - dz) / 16, 0, 1);                                     // nasce lá no fundo
    if (g.mt > 0) {                                                               // reconstrução: encolhe e volta outro
      const m = (t - g.mt) / 0.5;
      if (m >= 0.5 && (g.kind !== g.nextKind || g.c !== g.nextC)) { g.kind = g.nextKind; g.c = g.nextC; g.t0 = t; }
      if (m >= 1) g.mt = -9; else grow *= m < 0.5 ? 1 - m * 2 : 1;
    }
    if (g.t0 > 0 && t - g.t0 < 0.7) grow *= elastic(clamp((t - g.t0) / 0.7, 0, 1), g.el);
    if (g.bA) { const ba = t - g.bT; if (ba < 2.5) grow *= 1 + g.bA * Math.exp(-ba * g.bK) * Math.cos(ba * g.bW); else g.bA = 0; }
    if (wave > 0.01) grow *= 1 + wave * 0.3 * Math.sin(g.z * 0.2 + T * 3);
    grow *= hscale;
    if (grow < 0.02) return;
    const hw = g.hw * grow, hh = g.hh * grow, sw = sway > 0.01 ? sway * Math.sin(T * 2.3 + g.z * 0.2) : 0;
    const cx = pathX(g.z) + g.ox + sw * 1.2, rl = g.roll + sw * 0.12;
    const lift = Math.abs(Math.sin(rl)) * hw + Math.abs(Math.cos(rl)) * hh;     // girado, ele sobe o bastante pra não afundar
    const cy = Math.max(AY, lift + 0.02);
    const yaw = g.flipT > 0 ? (t - g.flipT < 0.9 ? Math.PI * easeOut((t - g.flipT) / 0.9) : (g.flipT = -9, 0)) : 0;
    const skew = g.skew + geo, col = visibleOn((g.c + lfoHue) % 5, bgName), segN = dz > 60 ? 8 : 12, gp = g.gap + lfoArt;
    // multiplicação (acorde): portais dentro do portal, crescendo do centro (mais longe = desenha antes)
    const nestN = Math.max(g.nest, lfoMag > 0.15 ? 1 : 0);   // LFO magnetismo: um portal dentro de cada portal, pulsando
    if (nestN && dz < 64) {
      const nk = g.nest ? easeOut(clamp((t - g.nestT) / 0.5, 0, 1)) : lfoMag;
      for (let j = nestN; j >= 1; j--) {
        const sc = (1 - 0.23 * j) * nk; if (sc < 0.05) continue;
        const k2 = g.kind === 4 ? 0 : g.kind;
        frame(cx, cy, g.z + j * 0.4, hw * sc, hh * sc, rl + g.nestSpin * (t - g.nestT) * (j % 2 ? 1 : -1), yaw, k2, visibleOn((g.c + j * 2) % 5, bgName), 0, gp, skew, TH * 0.8, 8);
      }
    }
    if (g.kind === 4) for (let j = 2; j >= 1; j--) frame(cx, cy, g.z + j * 0.3, hw * (1 - j * 0.31), hh * (1 - j * 0.31), rl, yaw, 0, visibleOn((g.c + j) % 5, bgName), 0, gp, skew, TH * 0.85, 8);
    frame(cx, cy, g.z, hw, hh, rl, yaw, g.kind, col, g.broken, gp, skew, TH, segN);
    if (g.acc >= 0 && !(g.broken & 1) && g.kind !== 2) drawSphere(S, C, cx + hw * 0.55 * Math.cos(rl) - (hh + 0.35) * Math.sin(rl), cy + hw * 0.55 * Math.sin(rl) + (hh + 0.35) * Math.cos(rl), g.z, 0.42 * Math.min(1, grow), visibleOn(g.acc, bgName));
  }

  // ---------- quadro ----------
  const ord = [], dep = new Float32Array(MAXG + MAXP);
  let projFig = null;
  S = createStage(canvas, (dt, t) => {
    const vis = VIS(), T = t - t0;
    boost *= Math.exp(-dt * 1.4);
    baseZ += dt * 2.4 * speed * (1 + boost);
    camVel += (sprK * (surge - camOff) - 2 * sprZ * Math.sqrt(sprK) * camVel) * dt; camOff += camVel * dt;
    camZ = baseZ + camOff;
    while (gNext * GAP < camZ + FAR) makeGate(gNext++);
    rollT += rollV * dt; rollV *= Math.exp(-dt * rollVK); roll += (rollT - roll) * (1 - Math.exp(-dt * rollE));
    bend += (bendT - bend) * (1 - Math.exp(-dt * 1.2)); bendT *= Math.exp(-dt * bendK);
    orb += (orbT - orb) * (1 - Math.exp(-dt * 0.8)); orbT *= Math.exp(-dt * bendK);
    sway *= Math.exp(-dt * 0.5); wave *= Math.exp(-dt * waveK); dolly *= Math.exp(-dt * dollyK);
    posS += (vis.pos - posS) * (1 - Math.exp(-dt * 4));
    for (const g of G) {
      if (!g.on) continue;
      if (g.z < camZ - 2) { g.on = false; continue; }
      const k = 1 - Math.exp(-dt * 1.6);
      g.roll += (g.rollT - g.roll) * k; g.ox += (g.oxT - g.ox) * k; g.hw += (g.hwT - g.hw) * k; g.hh += (g.hhT - g.hh) * k;
      g.gap *= Math.exp(-dt * gapK); g.skew *= Math.exp(-dt * 0.12);
      if (g.nest && t - g.nestT > nestLife) g.nest = 0;
      if (g.broken && g.fixT > 0 && t > g.fixT) { g.broken = 0; g.fixT = -9; g.t0 = t; }        // se reconstrói
      if (g.built > 0 && t - g.built > g.life && g.mt < 0) { g.mt = t; g.nextKind = g.baseKind; g.nextC = g.baseC; g.built = -9; g.life = 1e9; counts.decons++; }
    }
    if (envLife < 1e8 && t - envT > envLife) { envLife = 1e9; envI = 0; envSwap = false; }
    let [bg, floor, sun] = ENV[envI];
    if (envSwap) [bg, floor] = [floor, bg];
    // câmera: no eixo do túnel, sempre pra frente; a órbita (SWEEP do baixo) tira ela do centro
    const oa = T * 0.7, ox = Math.cos(oa) * orb * 2.4 + posS * 2, oy = Math.sin(oa) * orb * 1.5;
    const cxw = pathX(camZ) + ox + Math.sin(T * 0.13) * 0.45, cyw = AY - 0.25 + oy + Math.sin(T * 0.09) * 0.22, lz = camZ + 12;
    lookAt(C, cxw, cyw, camZ, pathX(lz) + ox * 0.3, AY + oy * 0.2, lz);
    rollCam(C, roll + vis.rot * 0.5 + (sway > 0.01 ? sway * 0.08 * Math.sin(T * 2.1) : 0));
    C.f = (Math.min(S.W, S.H) * 0.9 / persp) * (1 + vis.persp * 0.4) * (1 + dolly * 0.35);
    C.bend = 0;
    const ctx = S.ctx;
    ctx.lineJoin = "round"; ctx.lineWidth = 0.8;
    const drawEnv = (bg, floor, sun) => {
      ctx.fillStyle = HEX[bg]; ctx.fillRect(0, 0, S.W, S.H);
      // o disco do fim do túnel (visto através de todos os portais)
      toCam(C, pathX(camZ + 600), AY + 4, camZ + 600, QQ, 0);
      focus.W = S.W; focus.H = S.H;
      if (QZ[0] > 1) {
        focus.x = S.cx + (C.f * QX[0]) / QZ[0]; focus.y = S.cy - (C.f * QY[0]) / QZ[0]; focus.r = (C.f * 80) / QZ[0];
        ctx.fillStyle = HEX[visibleOn(NAMES.indexOf(sun), bg) === NAMES.indexOf(sun) ? sun : "cream"]; ctx.beginPath(); ctx.arc(focus.x, focus.y, focus.r, 0, 6.2832); ctx.fill();
      }
      quad(S, C, cxw - 300, 0, camZ - 2, cxw + 300, 0, camZ - 2, cxw + 300, 0, camZ + 700, cxw - 300, 0, camZ + 700, HEX[floor]);
      // linhas do chão: a soleira de cada portal e dois trilhos (profundidade)
      const fi = NAMES.indexOf(floor), lineCol = TONE[fi][floor === "black" ? 0 : 2];
      for (const g of G) if (g.on && g.z - camZ > 0.5) { const px = pathX(g.z) + g.ox; drawLine3(S, C, px - 9, 0, g.z, px + 9, 0, g.z, 0.06, lineCol); }
      for (const rx of [-2.2, 2.2]) {
        for (let i = 0; i < 10; i++) { const zz = camZ + 1 + (i / 9) ** 2 * (FAR - 1); toCam(C, pathX(zz) + rx, 0, zz, PL, i); }
        polyline(S, C, 10, lineCol, 1.4);
      }
      // postes à beira do caminho (Night Driver: a profundidade marcada por postes que se renovam)
      ctx.strokeStyle = TONE[fi === 3 ? 4 : 3][fi === 3 ? 1 : 0]; ctx.lineWidth = 2; ctx.beginPath();   // um traço só pra todos os postes
      for (let z = Math.ceil((camZ + 1.5) / 3) * 3; z < camZ + FAR * 0.8; z += 3) for (const sx of [-5.6, 5.6]) {
        const px = pathX(z) + sx; toCam(C, px, 0, z, PL, 0); toCam(C, px, 1.3, z, PL, 1);
        if (PL[2][0] < C.near || PL[2][1] < C.near) continue;
        ctx.moveTo(S.cx + (C.f * PL[0][0]) / PL[2][0], S.cy - (C.f * PL[1][0]) / PL[2][0]); ctx.lineTo(S.cx + (C.f * PL[0][1]) / PL[2][1], S.cy - (C.f * PL[1][1]) / PL[2][1]);
      }
      ctx.stroke(); ctx.lineWidth = 0.8;
    };
    const fk = wipe.track(envI * 2 + (envSwap ? 1 : 0), t);   // a cor nova entra por uma forma (sem piscar a tela)
    if (fk !== null) { let [b0, f0, s0] = ENV[fk >> 1]; if (fk & 1) [b0, f0] = [f0, b0]; drawEnv(b0, f0, s0); ctx.save(); wipe.clip(S, t); drawEnv(bg, floor, sun); ctx.restore(); }
    else drawEnv(bg, floor, sun);
    // do mais longe pro mais perto
    ord.length = 0;
    for (let i = 0; i < MAXG; i++) if (G[i].on) { ord.push(i); dep[i] = G[i].z - camZ; }
    const grav = 12 * (1 + vis.gravity);
    for (let i = 0; i < MAXP; i++) {
      const p = pcs.P[i]; if (!p.on) continue;
      if (t - p.born > p.life || p.z < camZ - 1) { p.on = false; continue; }
      pcs.step(p, dt, 0, grav);
      ord.push(MAXG + i); dep[MAXG + i] = depthOf(C, p.x, p.y, p.z);
    }
    ord.sort((a, b) => dep[b] - dep[a]);
    const hscale = 1 + vis.scale * 0.3, geo = vis.geom * 0.5;
    lfoHue = vis.hue > 0.2 ? 1 + Math.round(vis.hue * 2) : vis.hue < -0.2 ? 3 + Math.round(vis.hue * 1.5) : 0; lfoMag = Math.abs(vis.magnet); lfoArt = Math.abs(vis.artic) * 1.2;
    for (const id of ord) {
      if (id < MAXG) drawGate(G[id], t, T, bg, hscale, geo);
      else pcs.draw(S, C, pcs.P[id - MAXG], t, bg);
    }
    if (figs) {
      figs.update(dt, t, 0, PR("perc"));
      if (!projFig) projFig = figProjector(S, C);
      figs.draw(ctx, projFig, [HEX.red, HEX.blue, HEX.yellow, bg === "black" ? HEX.cream : HEX.black], TONE[3][0], HEX[bg], t);
    }
    if (vis.frag > 0.05 && Math.random() < vis.frag * dt * 12) hat(0.3 * vis.frag, { ...NEU });   // LFO → partículas entre as notas
  });

  reset();
  const state = () => {
    const gates = G.reduce((n, g) => n + (g.on ? 1 : 0), 0), pieces = pcs.count(), walkers = figs ? figs.active() : 0;
    return { ...counts, gates, pieces, walkers, objects: gates + pieces + walkers, roll: +roll.toFixed(2), env: envI, envSwap, bend: +bend.toFixed(2), orb: +orb.toFixed(2), surge: +(surge - camOff).toFixed(2),
      nested: G.reduce((n, g) => n + (g.on && g.nest ? 1 : 0), 0), broken: G.reduce((n, g) => n + (g.on && g.broken ? 1 : 0), 0), skewed: G.reduce((n, g) => n + (g.on && g.skew > 0.05 ? 1 : 0), 0),
      kinds: G.reduce((a, g) => { if (g.on) a[g.kind] = (a[g.kind] || 0) + 1; return a; }, {}), speed, persp, quality: +S.quality.toFixed(2) };
  };
  return {
    hit, reset, canvas, state,
    setSpeed: (x) => { if (Number.isFinite(+x)) speed = clamp(+x, 0.2, 3); },
    setPerspective: (x) => { if (Number.isFinite(+x)) persp = clamp(+x, 0.5, 2.5); },
    setBpm: (b) => { if (b > 30 && b < 300) bpm = b; },
    destroy: () => { S.destroy(); ord.length = 0; pcs.clear(); if (figs) figs.clear(); },
    focus: () => focus,
  };
}

// =====================================================================================
// 034 — TEAR INFINITO
// Um tecido Bauhaus (as listras e blocos das tecelãs da escola) que se tece até o horizonte.
// A câmera voa baixo sobre ele; lá na frente, o pente bate e a lançadeira cruza a urdidura;
// depois da última fileira só os fios do urdume seguem pro infinito.
// - KICK  tece: a lançadeira cruza e 1–3 fileiras novas descem e assentam (a câmera segue).
//         COLOR paleta da trama (0 = as listras) · SHAPE armação (tafetá, sarja, cetim,
//         panamá, blocos) · SWEEP deslocamento e diagonais · CONTOUR elasticidade das
//         fileiras · DISTORTION furos e torções · DECAY quanto a fileira dura (se desfia)
// - BASS  rotação, profundidade e órbita: o tecido ondula como pano; COLOR direção da onda ·
//         SHAPE o tecido se curva rumo ao infinito · SWEEP trajetória da câmera · CONTOUR
//         rígido → fluido · DISTORTION rugas · DECAY quanto dura
// - HAT   fiapos saltando do tecido. COLOR tipo · SHAPE angulosidade · SWEEP explosão/
//         chuva/órbita/vórtice/voo · CONTOUR dispersão · DECAY vida · DIST tremor
// - SNARE as cores mudam (fundo e urdume) e um pedaço do tecido rasga e voa (e se refaz).
//         COLOR organização · SHAPE tamanho do rasgo · SWEEP direção · CONTOUR força ·
//         DECAY volta das cores e tempo até se refazer
// - CHORD reorganização: a armação de tudo que está à vista muda numa onda, e o motivo se
//         multiplica. COLOR distribuição das cores (listras, xadrez, blocos, sequência) ·
//         SHAPE armação · SWEEP diagonal e inversão (o avesso) · CONTOUR articulação →
//         fileiras se afastam → desmontagem · DECAY quanto dura
// - PERC  figuras andando por cima do tecido
// =====================================================================================
export function createInfiniteLoom(canvas) {
  const C = makeCam();
  let speed = 1, persp = 1, bpm = null;
  const ENV = [ // fundo, base do tecido (o que aparece entre os fios)
    ["cream", "black"], ["blue", "cream"], ["black", "red"], ["yellow", "black"], ["red", "black"], ["cream", "blue"], ["black", "yellow"],
  ];
  const ENV_LIGHT = [0, 3, 5], ENV_DARK = [1, 2, 6];
  const WARPS = [ // cor de cada fio do urdume
    [3, 3, 4, 4, 3, 3, 4, 4, 3, 3, 4, 4, 3, 3, 4, 4],
    [0, 0, 4, 4, 1, 1, 4, 4, 2, 2, 4, 4, 0, 0, 4, 4],
    [1, 1, 1, 1, 3, 3, 3, 3, 1, 1, 1, 1, 3, 3, 3, 3],
    [2, 4, 2, 4, 2, 4, 2, 4, 2, 4, 2, 4, 2, 4, 2, 4],
    [0, 3, 0, 3, 0, 3, 0, 3, 0, 3, 0, 3, 0, 3, 0, 3],
  ];
  const STRIPE = [0, 0, 2, 4, 1, 1, 3, 4, 2, 2, 0, 4, 1, 3];      // a sequência das tramas (listras)
  const NX = 16, CW = 1.3, ROW = 1.0, LEAD = 26, MAXR = 64, MAXP = 260, TOPH = 0.16, FARW = 46;
  const X0 = -((NX - 1) / 2) * CW, XL = X0 - CW / 2, XR = -XL;
  const RW = Array.from({ length: MAXR }, () => ({
    on: false, k: 0, z: 0, st: 0, nst: 0, pst: 0, mt: -9, c: 0, nc: 0, pc: 0, nshift: 0, ninv: false, revT: 1e9,
    t0: -9, el: 0, shift: 0, inv: false, holes: 0, tear: 0, tearT: -9, skew: 0, life: 1e9, born: 0, dieT: -9, bT: -9, bA: 0, gap: 0, wr: 0, ox: 0, oxT: 0,
  }));
  const warpC = new Int8Array(NX);
  const pcs = makePieces(MAXP);
  let camZ = 0, fellK = 0, stripeI = 0, shiftAcc = 0, baseSt = 0, warpI = 0;
  let waveA = 0, waveK = 1, waveW = 3, waveDir = 0, bend = 0, bendT = 0, bendK = 0.15, camAmp = 0, camAmpT = 0, wrinkle = 0, roll = 0, rollT = 0;
  let envI = 0, envSwap = false, envT = -9, envLife = 1e9, gapK = 1.1, shT = -9, shDir = 1, shC = 0, shArc = 0, shZ = 0, shDur = 0.36, beatT = -9, beatA = 0;
  let posS = 0, TT = 0, counts, figs, lfoHue = 0, lfoMag = 0, lfoArt = 0, lfoGeo = 0, selv = "#222";
  const wipe = makeWipe();
  const focus = { x: 0, y: 0, r: 0, W: 1, H: 1 };                  // o ponto de fuga do tecido na tela (px)
  let t0 = now();

  const row = (k) => RW[((k % MAXR) + MAXR) % MAXR];
  const valid = (r, k) => r.on && r.k === k;
  const setWarp = (i) => { warpI = i; const w = WARPS[i]; for (let j = 0; j < NX; j++) warpC[j] = w[j]; };
  // altura do tecido (onda do baixo, rugas da DISTORTION)
  const surf = (x, z) => waveA * Math.sin((z - camZ) * 0.33 - TT * waveW) + (waveDir ? waveA * 0.5 * Math.sin(x * 0.45 - TT * waveW * 0.8) : 0)
    + (wrinkle > 0.01 ? wrinkle * 0.3 * Math.sin(z * 2.1 + x * 0.7) : 0);
  // urdume por cima (true) ou trama por cima (false): a armação
  function over(r, i) {
    const j = i + r.shift, k = r.k;
    let o;
    if (r.st === 0) o = ((j + k) & 1) === 0;                                          // tafetá
    else if (r.st === 1) o = ((j + k) & 3) < 2;                                       // sarja (diagonal)
    else if (r.st === 2) o = ((((j * 2 + k) % 5) + 5) % 5) === 0;                    // cetim (flutuações longas)
    else if (r.st === 3) o = (((j >> 1) + (k >> 1)) & 1) === 0;                       // panamá 2×2
    else o = ((Math.floor(j / 3) + Math.floor(k / 3)) & 1) === 0;                     // blocos
    return r.inv ? !o : o;
  }
  const cellColor = (r, i) => (over(r, i) ? warpC[i] : r.c);
  function weaveRow(tw, c, mat, st) {
    // o anel de fileiras não pode dar a volta: se o tecido correr demais, a câmera é puxada junto
    if ((fellK + 4) * ROW - camZ > (MAXR - 4) * ROW) camZ = (fellK + 8 - MAXR) * ROW;
    const k = fellK++, r = row(k);
    r.on = true; r.k = k; r.z = k * ROW; r.st = st || baseSt; r.mt = -9; r.revT = 1e9;
    r.c = mat ? pickC(RND, mat) : STRIPE[stripeI++ % STRIPE.length];
    r.t0 = tw; r.born = tw; r.el = c.contour; r.inv = false; r.tear = 0; r.bA = 0; r.gap = 0; r.ox = r.oxT = 0;
    shiftAcc += c.sweep * 1.25; r.shift = Math.round(shiftAcc);                         // SWEEP: diagonais
    r.holes = 0; if (c.dist > 0.05) for (let i = 0; i < NX; i++) if (Math.random() < c.dist * 0.28) r.holes |= 1 << i; // DISTORTION: furos
    r.skew = c.dist * (Math.random() < 0.5 ? -1 : 1) * (0.4 + Math.random() * 0.6);
    r.life = ANC(c.decay, [1.6, 4, 1e9, 1e9, 1e9]); r.dieT = -9; r.wr = Math.random() * 2 - 1;
    return r;
  }
  function reset() {
    t0 = now();
    for (const r of RW) r.on = false;
    pcs.clear();
    camZ = 0; fellK = -3; stripeI = 0; shiftAcc = 0; baseSt = 0; setWarp(0);
    waveA = 0; waveK = 1; waveW = 3; waveDir = 0; bend = 0; bendT = 0; bendK = 0.15; camAmp = 0; camAmpT = 0; wrinkle = 0; roll = 0; rollT = 0;
    envI = 0; envSwap = false; envT = -9; envLife = 1e9; gapK = 1.1; shT = -9; shDir = 1; beatT = -9; beatA = 0; posS = 0;
    counts = { kicks: 0, rows: 0, unravels: 0, basses: 0, piecesSent: 0, snares: 0, tears: 0, chords: 0, restructures: 0, percs: 0, echoes: 0 };
    if (figs) figs.clear(); else figs = FIGS() ? FIGS().swarm({ max: 24, size: 0.45 }) : null;
    while (fellK * ROW < camZ + LEAD + 2) weaveRow(-9, NEU, null, 0);
  }
  const visibleRows = (f) => { for (let k = Math.ceil((camZ + 0.3) / ROW); k < fellK; k++) { const r = row(k); if (valid(r, k)) f(r, k); } };

  // ---------- instrumentos ----------
  function kick(v, c) {
    const t = now(), mat = MATS[st5(c.color)], st = st5(c.shape), n = 1 + Math.round(2 * v);
    shDir = -shDir;
    for (let j = 0; j < n; j++) weaveRow(t + j * 0.07, c, mat, st);
    counts.rows += n;
    shT = t; shZ = (fellK - 1) * ROW; shC = row(fellK - 1).c; shArc = c.sweep; shDur = ANC(c.decay, [0.18, 0.26, 0.36, 0.5, 0.7]);
    beatT = t; beatA = 0.5 + 0.5 * v;
    // impacto: as fileiras perto do pente pulam (CONTOUR: elasticidade)
    for (let k = fellK - 9; k < fellK - n; k++) { const r = row(k); if (valid(r, k)) { r.bT = t; r.bA = (0.18 + 0.3 * v) * (1 + c.contour * 2.2) * (1 - (fellK - k) / 10); r.el = Math.max(r.el, c.contour); } }
    visibleRows((r) => {
      if (c.sweep > 0.05) r.oxT = (Math.random() - 0.5) * c.sweep * 2.4;                         // SWEEP: o tecido escorrega
      if (c.dist > 0.05) { if (Math.random() < c.dist * 0.2) r.holes |= 1 << ((Math.random() * NX) | 0); r.skew = (r.skew < 0 ? -1 : 1) * Math.max(Math.abs(r.skew), c.dist * 0.6); }
    });
    counts.kicks++;
  }
  function bass(v, c) {
    waveA = Math.min(1.5, waveA + 0.22 + 0.45 * v); waveDir = c.color > 0.5 ? 1 : 0;           // COLOR: direção da onda
    waveK = ANC(c.contour, [2.4, 1.6, 1, 0.6, 0.3]) * ANC(c.decay, [3, 1.8, 1, 0.55, 0.3]);    // CONTOUR: rígido → fluido · DECAY
    waveW = ANC(c.contour, [5, 4, 3, 2, 1.4]);
    bendT = (c.color > 0.5 ? -1 : 1) * c.shape * 0.6;                                          // SHAPE: o tecido se curva
    camAmpT = c.sweep;                                                                         // SWEEP: trajetória da câmera
    wrinkle = Math.max(wrinkle, c.dist);                                                       // DISTORTION: rugas
    bendK = ANC(c.decay, [1.2, 0.5, 0.15, 0.05, 0.01]);
    rollT += (c.color > 0.5 ? -1 : 1) * 0.1 * v;                                               // rotação: o horizonte inclina
    counts.basses++;
  }
  function hat(v, c) {
    const t = now(), n = 3 + Math.round(12 * v), kind = st5(c.color), mode = st5(c.sweep), life = ANC(c.decay, [0.35, 0.6, 1, 2, 4]), disp = 1 + c.contour * 1.2;
    for (let i = 0; i < n; i++) {
      const z = camZ + 4 + Math.random() * 20, i0 = (Math.random() * NX) | 0, x = X0 + i0 * CW, k = Math.round(z / ROW), r = row(k), y0 = surf(x, z) + TOPH + 0.1;
      const p = pcs.add(t);
      p.kind = kind; p.mode = mode; p.life = life * (0.7 + Math.random() * 0.6); p.asp = 1 + c.shape * 1.5; p.vib = c.contour; p.jit = c.dist;
      p.c = valid(r, k) ? cellColor(r, i0) : warpC[i0];
      p.x = x + (c.pan || 0) * 4; p.y = y0; p.z = z;
      p.vx = (Math.random() - 0.5) * 3 * disp; p.vz = (Math.random() - 0.5) * 3 * disp; p.vy = 3 + Math.random() * 4 * (0.5 + v);
      if (mode === 1) { p.y = 7 + Math.random() * 4; p.vy = -2 - Math.random() * 2; p.vx *= 0.2; p.vz *= 0.2; }
      else if (mode === 2) { p.ox = x; p.oz = z; p.oy = y0 + 0.6 + Math.random(); p.ang = Math.random() * 6.28; p.rad = 0.5 + Math.random() * 1.2 * disp; p.w = 3 + 4 * v; p.vx = 0; p.vy = 0.3; p.vz = 0; }
      else if (mode === 3) { p.pl = 1; p.ox = 0; p.oy = 3; p.oz = z; p.ang = Math.atan2(y0 - 3, x); p.rad = Math.abs(x) * 0.5 + 1.5; p.w = 1.5 + 2 * v; p.vx = 0; p.vy = 0; p.vz = -3; }
      else if (mode === 4) { p.vz = -(9 + 7 * v); p.vy = 1 + Math.random() * 2; }
      p.s = (0.08 + Math.random() * 0.15 * (0.6 + v)) * (1 + (c.pitch || 0) * 0.4);
    }
    counts.piecesSent += n;
  }
  // rasgo: as casas dentro do raio voam (na cor delas) e o buraco se refaz depois
  function tear(zc, ic, rad, dir, force, rep, t, v) {
    let sent = 0;
    for (let k = Math.round((zc - rad * ROW) / ROW); k <= Math.round((zc + rad * ROW) / ROW); k++) {
      const r = row(k); if (!valid(r, k)) continue;
      for (let i = 0; i < NX; i++) {
        const dk = (k * ROW - zc) / ROW, di = i - ic;
        if (force > 1.2 && di * di + dk * dk <= (rad + 2.5) * (rad + 2.5)) { r.bT = t; r.bA = Math.max(r.bA, (force - 1) * 0.5); } // CONTOUR: o rasgo sacode as fileiras em volta
        if (di * di + dk * dk > rad * rad || r.tear & (1 << i)) continue;
        r.tear |= 1 << i; r.tearT = t + rep * (0.8 + Math.random() * 0.4);
        if (sent < 40) {
          const p = pcs.add(t), x = X0 + i * CW + r.ox;
          p.kind = 2; p.life = 0.8 + Math.random() * 0.8; p.c = cellColor(r, i); p.x = x; p.y = surf(x, r.z) + TOPH; p.z = r.z;
          shardVel(p, dir, (2 + Math.random() * 3) * force, Math.sign(x || 1), 1); p.vy = Math.abs(p.vy) + 1.5 * force;
          p.s = 0.16 + Math.random() * 0.14; sent++;
        }
      }
    }
    counts.piecesSent += sent;
    return sent;
  }
  function snare(v, c) {
    const t = now(), org = st5(c.color);
    envI = pickEnv(org, envI, ENV.length, ENV_LIGHT, ENV_DARK); envSwap = org === 3 ? !envSwap : false;
    setWarp(org === 4 ? (warpI + 1) % WARPS.length : (warpI + 1 + ((Math.random() * (WARPS.length - 1)) | 0)) % WARPS.length); // mudança cromática do urdume
    envT = t; envLife = ANC(c.decay, [0.35, 0.9, 1e9, 1e9, 1e9]);
    const rep = ANC(c.decay, [0.5, 1, 2.2, 4.5, 9]);
    if (tear(camZ + 7 + Math.random() * 14, (Math.random() * NX) | 0, 1 + c.shape * 3.5, st5(c.sweep), 0.7 + c.contour * 1.6, rep, t, v)) counts.tears++;
    if (c.dist > 0.05) visibleRows((r) => { r.skew = (r.skew < 0 ? -1 : 1) * Math.max(Math.abs(r.skew), c.dist * (0.6 + Math.random() * 0.6)); });
    counts.snares++;
  }
  function chord(v, c) {
    const t = now(), lay = st5(c.color), cfg = st5(c.shape);
    const target = cfg || (baseSt + 1) % 5;            // SHAPE: armação (0 = a próxima da sequência)
    baseSt = target;
    const life = ANC(c.decay, [0.7, 1.6, 1e9, 1e9, 1e9]), A = STRIPE[stripeI % STRIPE.length], B = A === 4 ? 3 : 4;
    if (lay === 2) setWarp(4);
    visibleRows((r, k) => {
      const d = (r.z - camZ) * 0.014;
      r.pst = r.st; r.pc = r.c; r.nst = target; r.mt = t + d; r.revT = life < 1e8 ? t + life + d : 1e9;
      r.nc = lay === 1 ? (k % 2 ? A : B) : lay === 2 ? ((k >> 1) % 2 ? 0 : 1) : lay === 3 ? [0, 2, 1, 4, 3][Math.floor(k / 4) % 5] : lay === 4 ? k % 5 : r.c; // COLOR
      r.nshift = c.sweep > 0.05 ? Math.round(k * c.sweep) : r.shift;                                                    // SWEEP: diagonal
      r.ninv = c.sweep > 0.8;                                                                                           // … e o avesso
      r.gap = Math.max(r.gap, c.contour);                                                                               // CONTOUR: articulação
      if (c.dist > 0.05) r.skew = (r.skew < 0 ? -1 : 1) * Math.max(Math.abs(r.skew), c.dist);
    });
    gapK = ANC(c.decay, [3, 1.8, 1.1, 0.5, 0.2]);
    if (c.contour > 0.85) tear(camZ + 5, NX / 2, 4, 4, 1.8, 2.5, t, v);                                                // desmontagem
    counts.chords++; counts.restructures++;
  }
  function perc(v, c) {
    if (!figs) return;
    const z = camZ + 6 + Math.random() * 16;
    figs.spawn(c, { x: (Math.random() - 0.5) * 12 + (c.pan || 0) * 3, y: surf(0, z) + TOPH, z, dir: Math.random() < 0.5 ? -1 : 1, vz: (Math.random() - 0.5) * 0.4 }, now());
    counts.percs++;
  }
  function echo(type, v, c) {
    counts.echoes++;
    if (type === "kick") { const r = weaveRow(now(), c, null, 0); r.c = row(fellK - 2).c; counts.rows++; }
    else if (type === "hat") hat(v * 0.6, c);
    else if (type === "snare") tear(camZ + 8 + Math.random() * 10, (Math.random() * NX) | 0, 1, st5(c.sweep), 0.7, 1.5, now(), v);
    else if (type === "bass") waveA = Math.min(1.5, waveA + 0.12 * v);
    else if (type === "chord") visibleRows((r) => { r.bT = now(); r.bA = 0.12 * v; });
    else if (type === "perc") perc(v, c);
  }
  function hit(type, amount = 1, ctx) {
    const v = clamp(Number.isFinite(+amount) ? +amount : 1, 0, 1);
    const c = ctx || { ...PR(type), v };
    if (c.replica) return echo(type, v, c);
    if (type === "kick") kick(v, c); else if (type === "bass") bass(v, c); else if (type === "hat") hat(v, c); else if (type === "snare") snare(v, c);
    else if (type === "chord") chord(v, c); else if (type === "perc") perc(v, c);
  }

  // ---------- desenho ----------
  let S = null;
  // uma casa (ou flutuação) levantada: tampa + frente
  function cell(xa, xb, za, zb, y, sk, ci, front) {
    const ya = y + surfX(xa), yb = y + surfX(xb), za2 = za + sk * xa, zb2 = za + sk * xb;
    quad(S, C, xa, ya, za2, xb, yb, zb2, xb, yb, zb - za + zb2, xa, ya, zb - za + za2, TONE[ci][0]);
    if (front) quad(S, C, xa, ya, za2, xb, yb, zb2, xb, yb - TOPH, zb2, xa, ya - TOPH, za2, TONE[ci][2]);
  }
  let rowZ = 0;
  const surfX = (x) => surf(x, rowZ) - surf(0, rowZ);
  const HSH = (i, k) => (((i * 73856093) ^ (k * 19349663)) >>> 0) % 1000 / 1000;
  function drawRow(r, t, dt, dz, baseCol) {
    const a = r.t0 > 0 ? (t - r.t0) / (0.34 * (1 + r.el * 1.5)) : 1;
    let lift = a < 1 ? (1 - elastic(clamp(a, 0, 1), r.el)) * 1.3 : 0;            // a trama desce e assenta (com mola)
    if (a < 0) return;
    if (r.bA) { const ba = t - r.bT; if (ba < 1.2) lift += r.bA * Math.exp(-ba * 5) * Math.abs(Math.sin(ba * (8 + r.el * 14))); else r.bA = 0; }
    r.ox += (r.oxT - r.ox) * (1 - Math.exp(-dt * 2));
    rowZ = r.z;
    const ga = r.gap + lfoArt, y = surf(0, r.z) + lift + ga * 0.6 * (r.k % 2 ? 1 : -0.15), gz = ga * 0.3;
    const wc = (r.c + lfoHue) % 5, mo = lfoMag * Math.sin(r.k * 0.9 + TT * 2) * 1.6;   // LFO: cor da trama · magnetismo puxa as fileiras de lado
    const z0 = r.z - ROW / 2 + 0.02 + gz, z1 = r.z + ROW / 2 - 0.02 - gz, sk = (r.skew + lfoGeo) * 0.1, front = dz < 16;
    // a base da fileira (o que aparece entre os fios)
    quad(S, C, XL + r.ox, y + surfX(XL), z0 + sk * XL, XR + r.ox, y + surfX(XR), z0 + sk * XR, XR + r.ox, y + surfX(XR), z1 + sk * XR, XL + r.ox, y + surfX(XL), z1 + sk * XL, baseCol);
    // a ourela: a borda firme do tecido, dos dois lados (Stölzl: repetição com contraste)
    for (const [xa, xb] of [[XL - 0.42, XL], [XR, XR + 0.42]]) quad(S, C, xa + r.ox, y + TOPH + surfX(xa), z0 - 0.04 + sk * xa, xb + r.ox, y + TOPH + surfX(xb), z0 - 0.04 + sk * xb, xb + r.ox, y + TOPH + surfX(xb), z1 + 0.04 + sk * xb, xa + r.ox, y + TOPH + surfX(xa), z1 + 0.04 + sk * xa, selv);
    const dying = r.dieT > 0 ? t - r.dieT : -1, yt = y + TOPH;
    let i = 0;
    while (i < NX) {
      const bit = 1 << i;
      if ((r.tear | r.holes) & bit) { i++; continue; }                             // rasgo / furo: só a base
      const gone = dying > 0 && dying > HSH(i, r.k) * 1.2;                          // desfiada: sobra só o urdume
      if (gone || over(r, i)) {
        const x = X0 + i * CW + r.ox;
        cell(x - CW / 2 + 0.17, x + CW / 2 - 0.17, z0 - 0.02, z1 + 0.02, gone ? y + 0.05 : yt, sk, warpC[i], front);
        i++;
      } else {
        let j = i;
        while (j + 1 < NX && !((r.tear | r.holes) & (1 << (j + 1))) && !over(r, j + 1) && !(dying > 0 && dying > HSH(j + 1, r.k) * 1.2)) j++;
        cell(X0 + i * CW - CW / 2 + 0.03 + r.ox + mo, X0 + j * CW + CW / 2 - 0.03 + r.ox + mo, z0 + 0.13, z1 - 0.13, yt, sk, wc, front);
        i = j + 1;
      }
    }
  }
  const ord = [], dep = new Float32Array(MAXP), BM = new Float32Array(9);
  let projFig = null;
  S = createStage(canvas, (dt, t) => {
    const vis = VIS(), T = t - t0;
    TT = T * (0.6 + 0.4 * speed);
    // a câmera segue o tecido que vai sendo tecido (sem kick, ela para; a imagem continua viva)
    const want = fellK * ROW - LEAD;
    camZ += clamp((want - camZ) * 1.2, 0, 12) * dt * Math.sqrt(speed);
    waveA *= Math.exp(-dt * waveK); wrinkle *= Math.exp(-dt * 0.5);
    bend += (bendT - bend) * (1 - Math.exp(-dt * 1.2)); bendT *= Math.exp(-dt * bendK);
    camAmp += (camAmpT - camAmp) * (1 - Math.exp(-dt * 0.8)); camAmpT *= Math.exp(-dt * bendK);
    roll += (rollT - roll) * (1 - Math.exp(-dt * 2)); rollT *= Math.exp(-dt * 0.6);
    posS += (vis.pos - posS) * (1 - Math.exp(-dt * 4));
    // fileiras: desfiar (DECAY), refazer rasgos, reorganização (acorde) e volta
    for (const r of RW) {
      if (!r.on) continue;
      if (r.z < camZ - 3) { r.on = false; continue; }
      if (r.dieT < 0 && r.life < 1e8 && t - r.born > r.life) { r.dieT = t; counts.unravels++; }
      if (r.tear && t > r.tearT) { r.tear = 0; r.t0 = t; r.el = 0.3; }
      if (r.mt > 0 && t >= r.mt) { r.st = r.nst; r.c = r.nc; r.shift = r.nshift; if (r.ninv) r.inv = !r.inv; r.mt = -9; r.t0 = t - 0.12; }
      if (r.revT < 1e8 && t >= r.revT) { r.st = r.pst; r.c = r.pc; r.inv = false; r.revT = 1e9; r.t0 = t - 0.12; }
      r.gap *= Math.exp(-dt * gapK);
    }
    if (envLife < 1e8 && t - envT > envLife) { envLife = 1e9; envI = 0; envSwap = false; }
    let [bg, base] = ENV[envI];
    if (envSwap) [bg, base] = [base, bg];
    const cxw = Math.sin(T * 0.05) * 1.2 * (1 + camAmp * 2.5) + posS * 2.5;
    const cyw = 2.5 + Math.sin(T * 0.07) * 0.25 + camAmp * (1.2 + Math.sin(T * 0.19)) + vis.scale * 0.5;
    const yaw = Math.sin(T * 0.031) * camAmp * 0.45 + vis.rot * 0.25;
    lookAt(C, cxw, cyw, camZ, cxw * 0.4 + Math.sin(yaw) * 9, 0, camZ + Math.cos(yaw) * 9);
    rollCam(C, roll);
    C.f = (Math.min(S.W, S.H) * 0.95 / persp) * (1 + vis.persp * 0.4);
    C.bend = Math.abs(bend) > 0.01 ? bend * 0.6 : 0;
    const ctx = S.ctx;
    ctx.lineJoin = "round"; ctx.lineWidth = 0.8;
    const bi = NAMES.indexOf(bg), baseCol = TONE[NAMES.indexOf(base)][base === "black" ? 1 : 2];
    // fundo e o chão lá embaixo (faixa sólida no tom do fundo) dá o horizonte
    const drawEnv = (bgN) => { const b = NAMES.indexOf(bgN); ctx.fillStyle = HEX[bgN]; ctx.fillRect(0, 0, S.W, S.H); quad(S, C, -300, -1.2, camZ - 2, 300, -1.2, camZ - 2, 300, -1.2, camZ + 600, -300, -1.2, camZ + 600, TONE[b][bgN === "black" ? 0 : 1]); };
    const fk = wipe.track(envI * 2 + (envSwap ? 1 : 0), t);   // a cor nova entra por uma forma (sem piscar a tela)
    if (fk !== null) { let [b0, s0] = ENV[fk >> 1]; if (fk & 1) [b0, s0] = [s0, b0]; drawEnv(b0); ctx.save(); wipe.clip(S, t); drawEnv(bg); ctx.restore(); }
    else drawEnv(bg);
    selv = bg === "black" ? TONE[4][1] : TONE[3][0];
    // ponto de fuga (onde os fios do urdume somem): dali nasce a janela pro outro mundo
    focus.W = S.W; focus.H = S.H;
    toCam(C, 0, 0.5, camZ + 400, QQ, 0);
    if (QZ[0] > 1) { focus.x = S.cx + (C.f * QX[0]) / QZ[0]; focus.y = S.cy - (C.f * QY[0]) / QZ[0]; focus.r = (C.f * 30) / QZ[0]; }
    // além da última fileira: só os fios do urdume, até o infinito
    const fellZ = fellK * ROW - ROW / 2;
    for (let i = 0; i < NX; i++) {
      const x = X0 + i * CW;
      for (let j = 0; j < 8; j++) { const zz = fellZ + (j / 7) ** 2 * 110; toCam(C, x, surf(x, zz) + 0.06, zz, PL, j); }
      polyline(S, C, 8, TONE[warpC[i]][warpC[i] === 3 ? 0 : 1], Math.max(1, (C.f * 0.16) / Math.max(4, fellZ - camZ)));
    }
    // o pente (bate a cada kick) e a lançadeira (cruza a urdidura)
    const ba = t - beatT, swing = ba < 0.3 ? -0.9 * beatA * Math.sin((ba / 0.3) * Math.PI) : 0, rz = fellZ + 0.5 + swing;
    rotM(BM, 0, 0, 0);
    const rc = visibleOn(3, bg);
    boxM(S, C, 0, surf(0, rz) + 1.55, rz, XR + 0.6, 0.12, 0.12, BM, rc);
    boxM(S, C, 0, surf(0, rz) + 0.22, rz, XR + 0.6, 0.08, 0.12, BM, rc);
    for (const sx of [-1, 1]) boxM(S, C, sx * (XR + 0.6), surf(0, rz) + 0.9, rz, 0.14, 0.78, 0.14, BM, rc);
    if (t - shT < shDur) {
      const s = (t - shT) / shDur, x = (shDir > 0 ? -1 : 1) * (XR + 2) * (1 - 2 * s);
      boxM(S, C, x, surf(x, shZ) + 0.45 + shArc * 2.5 * Math.sin(Math.PI * s), shZ - 0.35, 0.95, 0.15, 0.22, BM, visibleOn(shC, bg));
    }
    // as fileiras, de longe pra perto
    const kMin = Math.ceil((camZ + 0.3) / ROW);
    for (let k = fellK - 1; k >= kMin; k--) {
      const r = row(k); if (!valid(r, k)) continue;
      const dz = r.z - camZ; if (dz > FARW) continue;
      drawRow(r, t, dt, dz, baseCol);
    }
    ord.length = 0;
    const grav = 12 * (1 + vis.gravity);
    for (let i = 0; i < MAXP; i++) {
      const p = pcs.P[i]; if (!p.on) continue;
      if (t - p.born > p.life || p.z < camZ - 1) { p.on = false; continue; }
      pcs.step(p, dt, surf, grav);
      ord.push(i); dep[i] = depthOf(C, p.x, p.y, p.z);
    }
    ord.sort((a, b) => dep[b] - dep[a]);
    for (const id of ord) pcs.draw(S, C, pcs.P[id], t, bg);
    lfoHue = vis.hue > 0.2 ? 1 + Math.round(vis.hue * 2) : vis.hue < -0.2 ? 3 + Math.round(vis.hue * 1.5) : 0; lfoMag = Math.abs(vis.magnet); lfoArt = Math.abs(vis.artic); lfoGeo = vis.geom * 0.8;
    if (figs) {
      figs.update(dt, t, (x, z) => surf(x, z) + TOPH, PR("perc"));
      if (!projFig) projFig = figProjector(S, C);
      figs.draw(ctx, projFig, [HEX.red, HEX.blue, HEX.yellow, bg === "black" ? HEX.cream : HEX.black], TONE[3][0], HEX[bg], t);
    }
    if (vis.frag > 0.05 && Math.random() < vis.frag * dt * 12) hat(0.3 * vis.frag, { ...NEU });
  });

  reset();
  const state = () => {
    let rows = 0, torn = 0, holes = 0, unr = 0; const sts = {};
    for (const r of RW) if (r.on && r.z >= camZ - 0.5) { rows++; if (r.tear) torn++; if (r.holes) holes++; if (r.dieT > 0) unr++; sts[r.st] = (sts[r.st] || 0) + 1; }
    const pieces = pcs.count(), walkers = figs ? figs.active() : 0;
    return { ...counts, rowsOn: rows, torn, holed: holes, unraveled: unr, structures: sts, baseSt, warp: warpI, pieces, walkers, objects: rows + pieces + walkers,
      wave: +waveA.toFixed(2), waveDir, bend: +bend.toFixed(2), camAmp: +camAmp.toFixed(2), env: envI, envSwap, fell: fellK, speed, persp, quality: +S.quality.toFixed(2) };
  };
  return {
    hit, reset, canvas, state,
    setSpeed: (x) => { if (Number.isFinite(+x)) speed = clamp(+x, 0.2, 3); },
    setPerspective: (x) => { if (Number.isFinite(+x)) persp = clamp(+x, 0.5, 2.5); },
    setBpm: (b) => { if (b > 30 && b < 300) bpm = b; },
    destroy: () => { S.destroy(); ord.length = 0; pcs.clear(); if (figs) figs.clear(); },
    focus: () => focus,
  };
}

// =====================================================================================
// 035 — MODULADOR (luz-espaço)
// Uma escultura cinética de placas, disco perfurado, varetas, espiral e esfera girando num
// eixo; sombras sólidas no chão. Ela se repete num campo sem fim de cópias que giram em
// atraso, como uma onda atravessando o infinito. A câmera orbita a escultura.
// - KICK  impacto, expansão e reconstrução: os braços se abrem e voltam; um módulo encolhe e
//         volta outro; às vezes nasce um módulo novo. COLOR material · SHAPE o que nasce
//         (placa, disco, varetas, espiral, esfera) · SWEEP direção da expansão (raio,
//         altura, espiral, um lado, alternado) · CONTOUR elasticidade · DISTORTION
//         assimetria e ruptura · DECAY quanto a expansão segura (e a vida dos módulos novos)
// - BASS  rotação, profundidade e órbita: o giro acelera, a câmera se aproxima e acelera a
//         órbita. COLOR sentido · SHAPE o eixo inclina e precessa · SWEEP trajetória da
//         câmera · CONTOUR rígido → fluido · DISTORTION tremor · DECAY quanto dura
// - HAT   pontos de luz saindo dos módulos. COLOR tipo · SHAPE angulosidade · SWEEP
//         explosão/chuva/órbita/vórtice/voo · CONTOUR dispersão · DECAY vida · DIST tremor
// - SNARE o ambiente muda de cor (fundo, chão, sombras) e módulos se soltam e voam (voltam
//         depois). COLOR organização · SHAPE quantos · SWEEP direção · CONTOUR força ·
//         DECAY volta das cores e tempo até voltarem
// - CHORD multiplicação e reorganização do campo infinito: as cópias se adensam e mudam de
//         formação. COLOR formação (grade, anéis, espiral, avenidas, xadrez) · SHAPE escala
//         das cópias · SWEEP onda de giro e inversão (cópias penduradas no céu) · CONTOUR
//         articulação → módulos se afastam → desmontagem · DECAY quanto dura
// - PERC  figuras andando em volta da escultura
// =====================================================================================
export function createLightModulator(canvas) {
  const C = makeCam();
  let speed = 1, persp = 1, bpm = null;
  const ENV = [ // fundo, chão
    ["cream", "cream"], ["yellow", "cream"], ["black", "black"], ["blue", "black"], ["red", "cream"], ["cream", "black"], ["blue", "blue"],
  ];
  const ENV_LIGHT = [0, 1, 4], ENV_DARK = [2, 3, 6];
  const MAXM = 10, MAXPART = 720, MAXP = 220, NC = 48, H = 11, LX = 0.42, LZ = 0.26, RMIN = 13;
  const ORIG = [ // tipo, altura, raio do braço, ângulo, giro relativo, cor
    [0, 1.2, 0.9, 0, 1, 0], [1, 2.0, 0, 0, -0.6, 4], [2, 2.75, 0, 0.4, 1.4, 3], [3, 3.3, 0.6, 1.2, 0.8, 2], [4, 4.6, 1.1, 2.4, -1, 1], [0, 0.75, 1.3, 3.1, 0.5, 1],
  ];
  const MOD = Array.from({ length: MAXM }, () => ({
    on: false, type: 0, y: 1, r: 1, a: 0, w: 1, c: 0, s: 1, t0: -9, mt: -9, nt: 0, nc: 0, el: 0, tilt: 0, tiltT: 0,
    det: false, dx: 0, dy: 0, dz: 0, vx: 0, vy: 0, vz: 0, dsp: 0, reT: -9, life: 1e9, born: 0, extra: false, dieT: -9, wx: 0, wy: 0, wz: 0,
  }));
  const PT = Array.from({ length: MAXPART }, () => ({ k: 0, x: 0, y: 0, z: 0, a: 0, b: 0, c: 0, yaw: 0, tilt: 0, roll: 0, col: 0, d: 0 }));
  const pcs = makePieces(MAXP);
  // posições das cópias: de onde vêm (troca de formação), pra onde vão, e a de agora
  const FX = new Float32Array(NC), FZ = new Float32Array(NC), CXp = new Float32Array(NC), CZp = new Float32Array(NC), INV = new Float32Array(NC), SCL = new Float32Array(NC);
  const GRID = [], CHECK = [];
  for (let gx = -6; gx <= 6; gx++) for (let gz = -6; gz <= 6; gz++) { if (Math.max(Math.abs(gx), Math.abs(gz)) < 2) continue; GRID.push([gx, gz]); if (((gx + gz) & 1) === 0) CHECK.push([gx, gz]); }
  GRID.sort((a, b) => Math.hypot(a[0], a[1]) - Math.hypot(b[0], b[1])); CHECK.sort((a, b) => Math.hypot(a[0], a[1]) - Math.hypot(b[0], b[1]));
  let spin = 0, spinV = 0, spinK = 1, spinDir = 1, ex = 0, exV = 0, exK = 16, exZ = 1, exDir = 0, tiltA = 0, tiltT = 0, tiltK = 0.15, prec = 0;
  let orbA = 0, orbV = 0, camPull = 0, camAmp = 0, camAmpT = 0, wob = 0, gap = 0, gapK = 1.1;
  let form = 0, formT0 = -9, scaleCfg = 0, scK = 0, lag = 0.35, lagT = 0.35, invT = 0, mult = 0, multT = 0, formLife = 1e9, chordT = -9, cskew = 0;
  let envI = 0, envSwap = false, envT = -9, envLife = 1e9, ringT = -9, ringA = 0, posS = 0, nPT = 0, counts, figs, lfoHue = 0, lfoMag = 0, lfoArt = 0, lfoGeo = 0;
  const wipe = makeWipe();
  let t0 = now();

  function formPos(f, i, sp, out) {
    let x, z;
    if (f === 1) { let r0 = 0, j = 1; while (i >= r0 + 6 * j + 2) { r0 += 6 * j + 2; j++; } const a = ((i - r0) / (6 * j + 2)) * 6.2832 + j * 0.3; x = Math.cos(a) * (j + 1) * sp; z = Math.sin(a) * (j + 1) * sp; }
    else if (f === 2) { const a = i * 2.39996, r = sp * (1.6 + 1.18 * Math.sqrt(i)); x = Math.cos(a) * r; z = Math.sin(a) * r; }
    else if (f === 3) { x = [-2.2, -1.1, 1.1, 2.2][i % 4] * sp; z = (Math.floor(i / 4) - 5.5) * sp * 0.9; }
    else { const c = (f === 4 ? CHECK : GRID)[i % (f === 4 ? CHECK.length : GRID.length)], k = f === 4 ? 0.85 : 1; x = c[0] * sp * k; z = c[1] * sp * k; }
    const d = Math.hypot(x, z);
    if (d < RMIN) { const k = (RMIN + (RMIN - d) * 0.3) / Math.max(0.01, d); x *= k; z *= k; }
    out[0] = x; out[1] = z;
  }
  const FP = [0, 0];
  function addModule(slot, type, y, r, a, w, c, t, extra) {
    const m = MOD[slot];
    m.on = true; m.type = type; m.y = y; m.r = r; m.a = a; m.w = w; m.c = c; m.s = 1; m.t0 = t; m.mt = -9; m.el = 0; m.tilt = m.tiltT = 0;
    m.det = false; m.dx = m.dy = m.dz = 0; m.vx = m.vy = m.vz = 0; m.reT = -9; m.life = 1e9; m.born = t; m.extra = extra; m.dieT = -9;
    return m;
  }
  function reset() {
    t0 = now();
    for (const m of MOD) m.on = false;
    ORIG.forEach((o, i) => addModule(i, o[0], o[1], o[2], o[3], o[4], o[5], -9, false));
    pcs.clear();
    spin = 0; spinV = 0; spinK = 1; spinDir = 1; ex = 0; exV = 0; exK = 16; exZ = 1; exDir = 0; tiltA = 0; tiltT = 0; tiltK = 0.15; prec = 0;
    orbA = 0.6; orbV = 0; camPull = 0; camAmp = 0; camAmpT = 0; wob = 0; gap = 0; gapK = 1.1;
    form = 0; formT0 = -9; scaleCfg = 0; scK = 0; lag = 0.35; lagT = 0.35; invT = 0; mult = 0; multT = 0; formLife = 1e9; chordT = -9; cskew = 0;
    envI = 0; envSwap = false; envT = -9; envLife = 1e9; ringT = -9; posS = 0;
    for (let i = 0; i < NC; i++) { formPos(0, i, 8, FP); FX[i] = CXp[i] = FP[0]; FZ[i] = CZp[i] = FP[1]; INV[i] = 0; SCL[i] = 1; }
    counts = { kicks: 0, rebuilds: 0, builds: 0, decons: 0, basses: 0, piecesSent: 0, snares: 0, detached: 0, chords: 0, formations: 0, percs: 0, echoes: 0 };
    if (figs) figs.clear(); else figs = FIGS() ? FIGS().swarm({ max: 20, size: 0.5 }) : null;
  }
  const attached = () => MOD.filter((m) => m.on && !m.det && m.dieT < 0);
  const TYPES = [0, 0, 1, 3, 4]; // SHAPE 1..4 → placa, disco, espiral, esfera (0 = qualquer)

  // ---------- instrumentos ----------
  function kick(v, c) {
    const t = now(), mat = MATS[st5(c.color)], sh = st5(c.shape);
    exK = ANC(c.decay, [90, 40, 16, 6, 2.5]); exZ = ANC(c.contour, [1, 0.6, 0.35, 0.2, 0.1]);   // DECAY: segura · CONTOUR: mola
    exV += (0.35 + 0.45 * v) * Math.sqrt(exK) * 2.72; exDir = st5(c.sweep);                     // impacto → expansão (SWEEP: direção)
    ringT = t; ringA = 0.6 + 0.4 * v;
    // reconstrução: um módulo encolhe e volta outro
    const list = attached();
    if (list.length) {
      const m = list[(Math.random() * list.length) | 0];
      m.mt = t; m.nt = sh ? (sh === 1 ? 0 : sh === 2 ? 1 : sh === 3 ? 3 : 4) : (Math.random() * 5) | 0; if (sh === 1 && Math.random() < 0.5) m.nt = 2;
      m.nc = mat ? pickC(RND, mat) : (m.c + 1 + ((Math.random() * 4) | 0)) % 5; m.el = c.contour; counts.rebuilds++;
    }
    // construção: às vezes nasce um módulo novo (e vive o DECAY)
    const free = MOD.findIndex((m) => !m.on);
    if (free >= 0 && Math.random() < 0.3 + 0.35 * v) {
      const m = addModule(free, sh ? TYPES[sh] : (Math.random() * 5) | 0, 0.9 + Math.random() * 4, 0.5 + Math.random() * 1.1, Math.random() * 6.28, (Math.random() < 0.5 ? -1 : 1) * (0.5 + Math.random()), mat ? pickC(RND, mat) : (Math.random() * 5) | 0, t, true);
      m.el = c.contour; m.life = ANC(c.decay, [1.5, 4, 12, 30, 1e9]) * (1 + (c.pitch || 0) * 0.3); counts.builds++;
    }
    // DISTORTION: assimetria (módulos inclinam) e ruptura (um se solta)
    if (c.dist > 0.05) {
      for (const m of list) m.tiltT = (Math.random() - 0.5) * 1.6 * c.dist;
      if (c.dist > 0.55 && list.length) detach(list[(Math.random() * list.length) | 0], st5(c.sweep), 0.6 + c.dist, t + 1.2);
    }
    counts.kicks++;
  }
  function bass(v, c) {
    spinDir = c.color > 0.5 ? -1 : 1;                                                           // COLOR: sentido
    spinV += spinDir * (0.8 + 2.2 * v);
    spinK = ANC(c.contour, [2.4, 1.6, 1, 0.6, 0.3]) * ANC(c.decay, [3, 1.8, 1, 0.55, 0.3]);   // CONTOUR: rígido → fluido · DECAY
    tiltT = c.shape * 0.45;                                                                     // SHAPE: o eixo inclina e precessa
    camAmpT = c.sweep;                                                                          // SWEEP: trajetória da câmera
    wob = Math.max(wob, c.dist);                                                                // DISTORTION: tremor
    tiltK = ANC(c.decay, [1.2, 0.5, 0.15, 0.05, 0.01]);
    camPull = Math.min(1, camPull + 0.25 + 0.3 * v);                                            // profundidade: a câmera se aproxima
    orbV += spinDir * 0.25 * v;                                                                 // órbita
    counts.basses++;
  }
  function hat(v, c) {
    const t = now(), n = 3 + Math.round(12 * v), kind = st5(c.color), mode = st5(c.sweep), life = ANC(c.decay, [0.35, 0.6, 1, 2, 4]), disp = 1 + c.contour * 1.2;
    const src = MOD.filter((m) => m.on);
    for (let i = 0; i < n; i++) {
      const m = src[(Math.random() * src.length) | 0], p = pcs.add(t);
      p.kind = kind; p.mode = mode; p.life = life * (0.7 + Math.random() * 0.6); p.asp = 1 + c.shape * 1.5; p.vib = c.contour; p.jit = c.dist;
      p.c = m ? m.c : 2; p.x = (m ? m.wx : 0) + (c.pan || 0) * 3; p.y = m ? m.wy : 2.5; p.z = m ? m.wz : 0;
      p.vx = (Math.random() - 0.5) * 4 * disp; p.vz = (Math.random() - 0.5) * 4 * disp; p.vy = 1 + Math.random() * 4 * (0.5 + v);
      if (mode === 1) { p.y = 6 + Math.random() * 3; p.x += (Math.random() - 0.5) * 6; p.z += (Math.random() - 0.5) * 6; p.vy = -2 - Math.random() * 2; p.vx *= 0.2; p.vz *= 0.2; }
      else if (mode === 2 || mode === 3) { p.ox = 0; p.oz = 0; p.oy = p.y; p.ang = Math.atan2(p.z, p.x); p.rad = Math.max(0.6, Math.hypot(p.x, p.z)) * (0.9 + Math.random() * 0.4 * disp) + 0.4; p.w = (2 + 3 * v) * spinDir; p.vx = 0; p.vz = 0; p.vy = mode === 3 ? 1.2 + v : 0.25; }
      else if (mode === 4) { const dx = C.px - p.x, dz = C.pz - p.z, l = Math.hypot(dx, dz) || 1; p.vx = (dx / l) * (6 + 5 * v); p.vz = (dz / l) * (6 + 5 * v); p.vy = 0.5 + Math.random(); }
      p.s = (0.06 + Math.random() * 0.12 * (0.6 + v)) * (1 + (c.pitch || 0) * 0.4);
    }
    counts.piecesSent += n;
  }
  function detach(m, dir, force, reT) {
    if (!m || m.det) return;
    m.det = true; m.reT = reT; m.dsp = (Math.random() - 0.5) * 8;
    const sp = (2 + Math.random() * 3) * force, ox = m.wx || 1, oz = m.wz || 0, l = Math.hypot(ox, oz) || 1;
    m.vx = (ox / l) * sp; m.vz = (oz / l) * sp; m.vy = sp * 0.8;
    if (dir === 1) { m.vx = Math.sign(ox || 1) * sp * 1.6; m.vz *= 0.3; }
    else if (dir === 2) { const dx = C.px - m.wx, dz = C.pz - m.wz, k = Math.hypot(dx, dz) || 1; m.vx = (dx / k) * sp * 1.4; m.vz = (dz / k) * sp * 1.4; }
    else if (dir === 3) { m.vy = -sp * 0.5; }
    else if (dir === 4) { m.vy = sp * 1.6; }
    counts.detached++;
  }
  function snare(v, c) {
    const t = now(), org = st5(c.color);
    envI = pickEnv(org, envI, ENV.length, ENV_LIGHT, ENV_DARK); envSwap = org === 3 ? !envSwap : false;
    envT = t; envLife = ANC(c.decay, [0.35, 0.9, 1e9, 1e9, 1e9]);
    const back = ANC(c.decay, [0.5, 1, 2, 4, 8]), list = attached(), n = Math.min(list.length, 1 + Math.round(c.shape * 3)), dir = st5(c.sweep), force = 0.7 + c.contour * 1.5;
    for (let i = 0; i < n; i++) {
      const m = list.splice((Math.random() * list.length) | 0, 1)[0];
      detach(m, dir, force, t + back * (0.8 + Math.random() * 0.4));
      for (let j = 0; j < 3 + Math.round(3 * v); j++) { const p = pcs.add(t); p.life = 0.7 + Math.random() * 0.7; p.c = m.c; p.x = m.wx; p.y = m.wy; p.z = m.wz; shardVel(p, dir, (2 + Math.random() * 3) * force, Math.sign(m.wx || 1), 1); p.s = 0.08 + Math.random() * 0.12; counts.piecesSent++; }
    }
    if (c.dist > 0.05) for (const m of MOD) if (m.on) m.tiltT = (Math.random() - 0.5) * 2 * c.dist;
    counts.snares++;
  }
  function chord(v, c) {
    const t = now(), f = st5(c.color);
    for (let i = 0; i < NC; i++) { FX[i] = CXp[i]; FZ[i] = CZp[i]; }                     // parte de onde as cópias estão
    form = f; formT0 = t; counts.formations++;                                           // COLOR: formação
    scaleCfg = st5(c.shape);                                                             // SHAPE: escala das cópias
    lagT = 0.35 + c.sweep * 1.6; invT = c.sweep > 0.8 ? 1 : 0;                           // SWEEP: onda de giro · inversão
    multT = 0.6 + 0.4 * v; formLife = ANC(c.decay, [0.8, 2, 6, 16, 1e9]); chordT = t;     // multiplicação (as cópias se adensam) · DECAY
    gap = Math.max(gap, c.contour); gapK = ANC(c.decay, [3, 1.8, 1.1, 0.5, 0.2]);        // CONTOUR: articulação
    if (c.contour > 0.85) for (const m of attached().slice(0, 3)) detach(m, 4, 1.2, t + 2.5); // … desmontagem
    cskew = Math.max(cskew, c.dist);                                                     // DISTORTION: as cópias inclinam
    counts.chords++;
  }
  function perc(v, c) {
    if (!figs) return;
    const a = Math.random() * 6.2832, R = 2.6 + Math.random() * 2.4, tx = -Math.sin(a), tz = Math.cos(a);
    figs.spawn(c, { x: Math.cos(a) * R + (c.pan || 0) * 2, y: 0, z: Math.sin(a) * R, dir: tx < 0 ? -1 : 1, vz: clamp(tz / Math.max(0.3, Math.abs(tx)), -2, 2) }, now());
    counts.percs++;
  }
  function echo(type, v, c) {
    counts.echoes++;
    if (type === "kick") { exV += (c.echo === "reverb" ? 0.12 : 0.2) * v * Math.sqrt(exK) * 2.72; ringT = now(); ringA = 0.4 * v; }
    else if (type === "hat") hat(v * 0.6, c);
    else if (type === "snare") { const l = attached(); if (l.length) detach(l[(Math.random() * l.length) | 0], st5(c.sweep), 0.6, now() + 1.2); }
    else if (type === "bass") spinV += (c.color > 0.5 ? -1 : 1) * 0.4 * v;
    else if (type === "chord") { chordT = now(); }
    else if (type === "perc") perc(v, c);
  }
  function hit(type, amount = 1, ctx) {
    const v = clamp(Number.isFinite(+amount) ? +amount : 1, 0, 1);
    const c = ctx || { ...PR(type), v };
    if (c.replica) return echo(type, v, c);
    if (type === "kick") kick(v, c); else if (type === "bass") bass(v, c); else if (type === "hat") hat(v, c); else if (type === "snare") snare(v, c);
    else if (type === "chord") chord(v, c); else if (type === "perc") perc(v, c);
  }

  // ---------- montagem da escultura (peças numa lista, depois ordenadas) ----------
  let S = null;
  const BM = new Float32Array(9), TV = [0, 0, 0];
  let ctl = 1, stl = 0, cpr = 1, spr = 0;
  function tp(x, y, z) { // inclinação/precessão do eixo (em volta da base)
    const a = x * cpr + z * spr, b = -x * spr + z * cpr;          // gira -prec
    const y2 = y * ctl - b * stl, b2 = y * stl + b * ctl;          // inclina
    TV[0] = a * cpr - b2 * spr; TV[1] = y2; TV[2] = a * spr + b2 * cpr; // volta +prec
  }
  function part(k, x, y, z, a, b, c, yaw, tilt, rl, col) {
    if (nPT >= MAXPART) return null;
    const p = PT[nPT++]; p.k = k; p.x = x; p.y = y; p.z = z; p.a = a; p.b = b; p.c = c; p.yaw = yaw; p.tilt = tilt; p.roll = rl; p.col = col; p.d = depthOf(C, x, y, z);
    return p;
  }
  // sombras sólidas no chão (só a escultura principal): luz de cima, um pouco de lado
  const HX = new Float32Array(8), HZ = new Float32Array(8), HI = new Int8Array(8), HU = new Int8Array(16);
  function hullShadow(n, col) {
    for (let i = 0; i < n; i++) HI[i] = i;
    for (let i = 1; i < n; i++) { const v = HI[i]; let j = i - 1; while (j >= 0 && (HX[HI[j]] > HX[v] || (HX[HI[j]] === HX[v] && HZ[HI[j]] > HZ[v]))) { HI[j + 1] = HI[j]; j--; } HI[j + 1] = v; }
    const cr = (o, a, b) => (HX[a] - HX[o]) * (HZ[b] - HZ[o]) - (HZ[a] - HZ[o]) * (HX[b] - HX[o]);
    let m = 0;
    for (let i = 0; i < n; i++) { while (m >= 2 && cr(HU[m - 2], HU[m - 1], HI[i]) <= 0) m--; HU[m++] = HI[i]; }
    for (let i = n - 2, lo = m + 1; i >= 0; i--) { while (m >= lo && cr(HU[m - 2], HU[m - 1], HI[i]) <= 0) m--; HU[m++] = HI[i]; }
    m = Math.min(8, m - 1);
    if (m < 3) return;
    for (let i = 0; i < m; i++) toCam(C, HX[HU[i]], 0.005, HZ[HU[i]], QQ, i);
    fillPoly(S, C, m, col);
  }
  function shadowBox(x, y, z, hw, hh, hd, M, col) {
    for (let i = 0; i < 8; i++) {
      const lx = (i & 1) ^ ((i >> 1) & 1) ? hw : -hw, ly = i & 2 ? hh : -hh, lz = i & 4 ? hd : -hd;
      const wy = Math.max(0, y + M[3] * lx + M[4] * ly + M[5] * lz);
      HX[i] = x + M[0] * lx + M[1] * ly + M[2] * lz + LX * wy; HZ[i] = z + M[6] * lx + M[7] * ly + M[8] * lz + LZ * wy;
    }
    hullShadow(8, col);
  }
  function shadowDisc(x, y, z, r, col) {
    for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.2832; HX[i] = x + LX * y + Math.cos(a) * r; HZ[i] = z + LZ * y + Math.sin(a) * r; }
    hullShadow(8, col);
  }
  // uma escultura: base, eixo, módulos. lod 0 = a principal (com sombras), 1 = cópia perto, 2 = cópia longe
  function sculpture(ox, oz, sc, sp, inv, lod, t, shCol, bgName, tilt) {
    const Y = (y) => (inv ? H - y * sc : y * sc);
    const vis = (ci) => visibleOn(ci, bgName);
    const main = lod === 0;
    part(2, ox, Y(0.25), oz, 1.5 * sc, 0.25 * sc, 0, 0, 0, 0, vis(3));
    if (main) shadowDisc(ox, 0, oz, 1.5, shCol);
    tp(0, 2.85, 0);
    const axx = TV[0] * sc, axy = TV[1], axz = TV[2] * sc;
    part(0, ox + axx, Y(axy), oz + axz, 0.06 * sc, 2.35 * sc, 0.06 * sc, -prec, tiltA * (inv ? -1 : 1) + tilt, 0, vis(3));
    if (main) { rotM(BM, -prec, tiltA, 0); shadowBox(ox + axx, axy, oz + axz, 0.06, 2.35, 0.06, BM, shCol); }
    let idx = 0;
    for (const m of MOD) {
      if (!m.on) continue;
      idx++;
      if (lod === 2 && (m.type === 3 || m.type === 2 || idx > 4)) continue;
      let s = m.s;
      if (m.mt > 0) { const q = (t - m.mt) / 0.45; if (q >= 0.5 && (m.type !== m.nt || m.c !== m.nc)) { m.type = m.nt; m.c = m.nc; m.t0 = t; } if (q >= 1) m.mt = -9; else if (q < 0.5) s *= 1 - q * 2; }
      if (m.t0 > 0 && t - m.t0 < 0.6) s *= elastic(clamp((t - m.t0) / 0.6, 0, 1), m.el);
      if (m.dieT > 0) s *= clamp(1 - (t - m.dieT) / 0.5, 0, 1);
      if (s < 0.02) continue;
      // expansão (kick): raio, altura, espiral, um lado, alternado
      let r = m.r, y = 0.5 + (m.y - 0.5) * (1 + (gap + lfoArt) * 0.8), ang = sp * m.w + m.a, side = 0;
      const e = ex * (main ? 1 : 0.6) + lfoMag * 0.6;                  // LFO magnetismo: os braços abrem e fecham
      if (exDir === 0) r = r * (1 + e * 0.8) + e * 0.5;
      else if (exDir === 1) y = 2.6 + (y - 2.6) * (1 + e * 0.6);
      else if (exDir === 2) { ang += e * idx * 0.5; r += e * 0.3; }
      else if (exDir === 3) side = e * 1.3;
      else y += (idx % 2 ? 1 : -1) * e * 0.7;
      if (wob > 0.01) { ang += wob * 0.15 * Math.sin(t * 17 + idx); y += wob * 0.05 * Math.sin(t * 23 + idx * 2); }
      const ca = Math.cos(ang), sa = Math.sin(ang);
      tp(ca * r + side, y, sa * r);
      let wx = TV[0] * sc + ox, wy = TV[1], wz = TV[2] * sc + oz;
      if (main) {
        if (m.det) { wx += m.dx; wy += m.dy; wz += m.dz; }
        m.wx = wx; m.wy = wy; m.wz = wz;
      }
      const yy = Y(wy), yaw = -ang + (main && m.det ? m.dsp * (t - m.reT + 3) * 0.3 : 0), tl = m.tilt + tilt, col = vis((m.c + lfoHue) % 5), ss = s * sc, sg = inv ? -1 : 1;
      // juntas (Christian Dell: braços e juntas articulados): no eixo e na ponta do braço
      if (main && r > 0.2 && (m.type === 0 || m.type === 4) && !m.det) { tp(0, y, 0); part(1, TV[0] + ox, Y(TV[1]), TV[2] + oz, 0.07, 0, 0, 0, 0, 0, vis(3)); part(1, wx, yy, wz, 0.06, 0, 0, 0, 0, 0, vis(3)); }
      if (m.type === 0) {                        // placa de metal (com o braço)
        if (lod < 2 && r > 0.2 && !(main && m.det)) { tp(ca * r * 0.5 + side * 0.5, y, sa * r * 0.5); part(0, TV[0] * sc + ox, Y(TV[1]), TV[2] * sc + oz, r * 0.5 * sc, 0.03 * sc, 0.03 * sc, -ang, 0, 0, vis(3)); }
        part(0, wx, yy, wz, 0.7 * ss, 0.035 * ss, 0.45 * ss, yaw, (0.35 + tl) * sg, 0, col);
        if (main) { rotM(BM, yaw, 0.35 + tl, 0); shadowBox(wx, wy, wz, 0.7 * ss, 0.035 * ss, 0.45 * ss, BM, shCol); }
      } else if (m.type === 1) {                 // disco perfurado
        const dp = part(2, wx, yy, wz, 0.95 * ss, 0.035 * ss, 0, 0, 0, 0, col);
        if (lod === 0 && dp) for (let j = 0; j < 5; j++) { const ha = ang + j * 1.2566; const hp = part(2, wx + Math.cos(ha) * 0.55 * ss, yy + 0.004, wz + Math.sin(ha) * 0.55 * ss, 0.12 * ss, 0.036 * ss, 0, 0, 0, 0, NAMES.indexOf(bgName)); if (hp) hp.d = dp.d - 0.01 - j * 0.001; }
        if (main) shadowDisc(wx, wy, wz, 0.95 * ss, shCol);
      } else if (m.type === 2) {                 // varetas em X
        for (let j = 0; j < 2; j++) {
          const yw = yaw + j * Math.PI / 2, rl = (j ? 0.4 : -0.4) + tl;
          part(0, wx, yy, wz, 1.05 * ss, 0.045 * ss, 0.045 * ss, yw, 0, rl * sg, col);
          if (main) { rotM(BM, yw, 0, rl); shadowBox(wx, wy, wz, 1.05 * ss, 0.045 * ss, 0.045 * ss, BM, shCol); }
        }
      } else if (m.type === 3) {                 // espiral de cubos
        const nC = lod === 0 ? 8 : 4;
        for (let j = 0; j < nC; j++) {
          const a2 = ang + j * 0.78 * (8 / nC); tp(Math.cos(a2) * (r * 0.7 + 0.25) + side, y + j * 0.13 * (8 / nC), Math.sin(a2) * (r * 0.7 + 0.25));
          let px = TV[0] * sc + ox, py = TV[1], pz = TV[2] * sc + oz;
          if (main && m.det) { px += m.dx; py += m.dy; pz += m.dz; }
          part(0, px, Y(py), pz, 0.11 * ss, 0.11 * ss, 0.11 * ss, -a2, tl, 0, vis(j % 2 ? (m.c + 2) % 5 : m.c));
          if (main && j % 2 === 0) { rotM(BM, -a2, tl, 0); shadowBox(px, py, pz, 0.11 * ss, 0.11 * ss, 0.11 * ss, BM, shCol); }
        }
      } else {                                   // esfera no braço
        if (lod < 2 && r > 0.2 && !(main && m.det)) { tp(ca * r * 0.5 + side * 0.5, y, sa * r * 0.5); part(0, TV[0] * sc + ox, Y(TV[1]), TV[2] * sc + oz, r * 0.5 * sc, 0.03 * sc, 0.03 * sc, -ang, 0, 0, vis(3)); }
        part(1, wx, yy, wz, 0.34 * ss, 0, 0, 0, 0, 0, col);
        if (main) shadowDisc(wx, wy, wz, 0.34 * ss, shCol);
      }
    }
  }

  // ---------- quadro ----------
  const ord = [], dep = new Float32Array(MAXPART + MAXP);
  let projFig = null;
  S = createStage(canvas, (dt, t) => {
    const vis = VIS(), T = t - t0;
    spinV *= Math.exp(-dt * spinK);
    spin += dt * (0.45 * spinDir + spinV) * speed;
    exV += (-exK * ex - 2 * exZ * Math.sqrt(exK) * exV) * dt; ex += exV * dt;
    tiltA += (tiltT - tiltA) * (1 - Math.exp(-dt * 1.5)); tiltT *= Math.exp(-dt * tiltK); prec += dt * 0.9;
    ctl = Math.cos(tiltA); stl = Math.sin(tiltA); cpr = Math.cos(prec); spr = Math.sin(prec);
    camAmp += (camAmpT - camAmp) * (1 - Math.exp(-dt * 0.8)); camAmpT *= Math.exp(-dt * tiltK);
    camPull *= Math.exp(-dt * 1.2); orbV *= Math.exp(-dt * 0.8); wob *= Math.exp(-dt * 0.6); gap *= Math.exp(-dt * gapK); cskew *= Math.exp(-dt * 0.3);
    orbA += dt * (0.12 + orbV) * speed;
    lag += (lagT - lag) * (1 - Math.exp(-dt * 1.2));
    posS += (vis.pos - posS) * (1 - Math.exp(-dt * 4));
    if (formLife < 1e8 && t - chordT > formLife) { for (let i = 0; i < NC; i++) { FX[i] = CXp[i]; FZ[i] = CZp[i]; } form = 0; formT0 = t; formLife = 1e9; multT = 0; lagT = 0.35; invT = 0; scaleCfg = 0; }
    mult += (multT - mult) * (1 - Math.exp(-dt * 1.5));
    scK += ((scaleCfg ? 1 : 0) - scK) * (1 - Math.exp(-dt * 2));
    // módulos: soltos (voam, caem, quicam e voltam), inclinação, vida dos novos
    for (const m of MOD) {
      if (!m.on) continue;
      m.tilt += (m.tiltT - m.tilt) * (1 - Math.exp(-dt * 2)); m.tiltT *= Math.exp(-dt * 0.4);
      if (m.det) {
        if (t < m.reT) { m.vy -= 9 * dt; m.dx += m.vx * dt; m.dy += m.vy * dt; m.dz += m.vz * dt; if (m.wy < 0.25 && m.vy < 0) { m.vy *= -0.4; m.vx *= 0.7; m.vz *= 0.7; m.dy += 0.25 - m.wy; } }
        else { const k = Math.exp(-dt * 5); m.dx *= k; m.dy *= k; m.dz *= k; if (Math.abs(m.dx) + Math.abs(m.dy) + Math.abs(m.dz) < 0.02) { m.det = false; m.dx = m.dy = m.dz = 0; m.t0 = t; m.el = 0.4; } }
      }
      if (m.extra && m.dieT < 0 && m.life < 1e8 && t - m.born > m.life) { m.dieT = t; counts.decons++; }
      if (m.dieT > 0 && t - m.dieT > 0.5) m.on = false;
    }
    if (envLife < 1e8 && t - envT > envLife) { envLife = 1e9; envI = 0; envSwap = false; }
    let [bg, floor] = ENV[envI];
    if (envSwap) [bg, floor] = [floor, bg];
    // câmera: orbita a escultura; o baixo aproxima (profundidade) e o SWEEP muda a trajetória
    const camR = 7.6 - camPull * 1.8 + camAmp * 1.6 * Math.sin(T * 0.21), camY = 3.4 + camAmp * 2.4 * Math.sin(T * 0.17 + 1) + vis.scale * 0.6;
    const ca = orbA + vis.rot * 0.6;
    lookAt(C, Math.cos(ca) * camR + posS * 2, camY, Math.sin(ca) * camR, posS, 2.3, 0);
    C.f = (Math.min(S.W, S.H) * 0.85 / persp) * (1 + vis.persp * 0.4);
    C.bend = 0;
    const ctx = S.ctx;
    ctx.lineJoin = "round"; ctx.lineWidth = 0.8;
    // chão da mesma cor do fundo = um tom abaixo (o horizonte aparece); sombras sempre mais escuras que o chão
    const fi = NAMES.indexOf(floor), same = floor === bg;
    const shCol = floor === "black" ? (same ? HEX.black : shade(HEX.black, 1.35)) : TONE[fi][2];
    const drawEnv = (bgN, flN) => { const f2 = NAMES.indexOf(flN), sm = flN === bgN; ctx.fillStyle = HEX[bgN]; ctx.fillRect(0, 0, S.W, S.H); quad(S, C, C.px - 400, 0, C.pz - 400, C.px + 400, 0, C.pz - 400, C.px + 400, 0, C.pz + 400, C.px - 400, 0, C.pz + 400, sm ? TONE[f2][flN === "black" ? 0 : 1] : HEX[flN]); };
    const wk = wipe.track(envI * 2 + (envSwap ? 1 : 0), t);   // a cor nova entra por uma forma (sem piscar a tela)
    if (wk !== null) { let [b0, f0] = ENV[wk >> 1]; if (wk & 1) [b0, f0] = [f0, b0]; drawEnv(b0, f0); ctx.save(); wipe.clip(S, t); drawEnv(bg, floor); ctx.restore(); }
    else drawEnv(bg, floor);
    // o impacto (kick): um anel que corre pelo chão
    const ra = t - ringT;
    if (ra < 0.9) { const rr = 1.7 + ra * 7, w = 0.14 * ringA * (1 - ra / 0.9); if (w > 0.01) for (let i = 0; i < 16; i++) { const a0 = (i / 16) * 6.2832, a1 = ((i + 1) / 16) * 6.2832; drawLine3(S, C, Math.cos(a0) * rr, 0.01, Math.sin(a0) * rr, Math.cos(a1) * rr, 0.01, Math.sin(a1) * rr, w, shCol); } }
    // as cópias: posição na formação (transição), escala, inversão, onda de giro
    nPT = 0;
    lfoHue = vis.hue > 0.2 ? 1 + Math.round(vis.hue * 2) : vis.hue < -0.2 ? 3 + Math.round(vis.hue * 1.5) : 0; lfoMag = Math.abs(vis.magnet); lfoArt = Math.abs(vis.artic); lfoGeo = vis.geom * 0.6;
    sculpture(0, 0, 1, spin, false, 0, t, shCol, bg, lfoGeo);
    const grav = 10 * (1 + vis.gravity);
    for (let i = 0; i < MAXP; i++) {
      const p = pcs.P[i]; if (!p.on) continue;
      if (t - p.born > p.life) { p.on = false; continue; }
      pcs.step(p, dt, 0, grav);
      part(3, p.x, p.y, p.z, i, 0, 0, 0, 0, 0, 0);
    }
    const fk = easeOut(clamp((t - formT0) / 1.4, 0, 1)), sp = 8 * (1 - 0.28 * mult), pop = 1 + 0.25 * Math.exp(-(t - chordT) * 3);
    for (let i = 0; i < NC; i++) {
      formPos(form, i, sp, FP);
      const x = FX[i] + (FP[0] - FX[i]) * fk, z = FZ[i] + (FP[1] - FZ[i]) * fk; CXp[i] = x; CZp[i] = z;
      const d = Math.hypot(x, z);
      const want = scaleCfg === 1 ? 0.6 : scaleCfg === 2 ? 1.45 : scaleCfg === 3 ? 0.5 + d / 40 : scaleCfg === 4 ? (i % 2 ? 0.6 : 1.4) : 1;
      SCL[i] += (1 + (want - 1) * scK - SCL[i]) * (1 - Math.exp(-dt * 2));
      INV[i] += ((invT && i % 2 ? 1 : 0) - INV[i]) * (1 - Math.exp(-dt * 1.6));
      const dc = depthOf(C, x, 2, z), dist = Math.hypot(x - C.px, z - C.pz);
      if (dc < 1 || dist > 80) continue;
      const sc = SCL[i] * pop * (INV[i] > 0.02 && INV[i] < 0.98 ? Math.abs(1 - 2 * INV[i]) * 0.9 + 0.1 : 1);
      sculpture(x, z, sc, spin - lag * d / 8, INV[i] > 0.5, dist < 24 ? 1 : 2, t, shCol, bg, cskew * 0.5 * Math.sin(i * 1.7) + lfoGeo);
    }
    ord.length = 0;
    for (let i = 0; i < nPT; i++) { ord.push(i); dep[i] = PT[i].d; }
    ord.sort((a, b) => dep[b] - dep[a]);
    for (const id of ord) {
      const p = PT[id];
      if (p.k === 0) { rotM(BM, p.yaw, p.tilt, p.roll); boxM(S, C, p.x, p.y, p.z, p.a, p.b, p.c, BM, p.col); }
      else if (p.k === 1) drawSphere(S, C, p.x, p.y, p.z, p.a, p.col);
      else if (p.k === 2) drawCylinder(S, C, p.x, p.y, p.z, p.a, p.b, p.col);
      else pcs.draw(S, C, pcs.P[p.a], t, bg);
    }
    if (figs) {
      figs.update(dt, t, 0, PR("perc"));
      if (!projFig) projFig = figProjector(S, C);
      figs.draw(ctx, projFig, [HEX.red, HEX.blue, HEX.yellow, bg === "black" ? HEX.cream : HEX.black], TONE[3][0], HEX[bg], t);
    }
    if (vis.frag > 0.05 && Math.random() < vis.frag * dt * 12) hat(0.3 * vis.frag, { ...NEU });
  });

  reset();
  const state = () => {
    const mods = MOD.reduce((n, m) => n + (m.on ? 1 : 0), 0), pieces = pcs.count(), walkers = figs ? figs.active() : 0;
    return { ...counts, modules: mods, detachedNow: MOD.reduce((n, m) => n + (m.on && m.det ? 1 : 0), 0), types: MOD.reduce((a, m) => { if (m.on) a[m.type] = (a[m.type] || 0) + 1; return a; }, {}),
      parts: nPT, pieces, walkers, objects: nPT + walkers, spin: +spinV.toFixed(2), ex: +ex.toFixed(2), exDir, tilt: +tiltA.toFixed(2), form, scaleCfg, mult: +mult.toFixed(2), lag: +lag.toFixed(2),
      env: envI, envSwap, camAmp: +camAmp.toFixed(2), speed, persp, quality: +S.quality.toFixed(2) };
  };
  return {
    hit, reset, canvas, state,
    setSpeed: (x) => { if (Number.isFinite(+x)) speed = clamp(+x, 0.2, 3); },
    setPerspective: (x) => { if (Number.isFinite(+x)) persp = clamp(+x, 0.5, 2.5); },
    setBpm: (b) => { if (b > 30 && b < 300) bpm = b; },
    destroy: () => { S.destroy(); ord.length = 0; pcs.clear(); if (figs) figs.clear(); },
  };
}

// ---------- peças compartilhadas com as experiências 9–16 (js/bauhaus-kit.js) ----------
export { makePieces, boxM, rotM, quad, rollCam, polyline, PL, QQ, shardVel, pickEnv, elastic };
