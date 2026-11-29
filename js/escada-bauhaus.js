/* SESSÃO 1 (1º mundo) — A ESCADA BAUHAUS (Oskar Schlemmer, Bauhaustreppe, 1932).
   O boneco de Schlemmer sobe uma escada sem fim: degraus sólidos que flutuam no vazio, ao lado de
   uma parede onde a música compõe planos de cor. Lá no alto abre a janela pro Jogo de Luzes
   (js/cruzamento.js). Mesmos papéis da Escada sem fim de antes, agora na estética das outras sessões:
   - KICK   um passo: ele sobe um degrau (no meio do degrau, no tempo). COLOR marca do impacto no
            degrau · SHAPE o corpo no passo (normal, comprime, torce, parte, implode) · SWEEP o salto
            (alto, pula degraus, de lado) · CONTOUR quique e elasticidade · DISTORTION o degrau inclina e
            racha · DECAY quanto a marca fica
   - TONE   a escada cresce: os próximos degraus se refazem. COLOR identidade (materiais) · SHAPE a
            escada (regular, íngreme, longa, com patamares, em zigue-zague) · SWEEP a escada se curva e a
            câmera passeia · CONTOUR os degraus sobem com mola · DISTORTION RUPTURA: abre um penhasco ·
            DECAY quanto os degraus duram (no fim, desabam)
   - SNARE  ele cresce. SHAPE quantos estilhaços · SWEEP pra onde voam · CONTOUR as partes do corpo
            se afastam · DISTORTION o corpo entorta (e a cor do ambiente muda, como em todas)
   - METAL  chuva de micropeças em volta dele (do kit)
   - CHORD  a parede muda: COLOR composição (campo, duas faixas, listras, grade de janelas, círculos) ·
            SHAPE quantos campos · SWEEP giro e ondulação · CONTOUR os planos entram com mola ·
            DISTORTION planos tortos · DECAY quanto dura
   - PERC   figuras na escada (do kit)
   QUEDA: degrau que falta (ruptura ou fim do DECAY) é penhasco — ele cai; caindo, o TONE abre o
   paraquedas e empurra pra frente, e o KICK cria uma plataforma embaixo; ele pousa e segue. Sem
   nada disso, depois de um tempo uma plataforma aparece. */
import { bauhausScene, HEX, NAMES, TONE, clamp, easeOut, st5, ANC, MATS, pickC, lookAt, elastic, mannequin, newJoints } from './bauhaus-kit.js';

const R = () => Math.random();
const TAU = Math.PI * 2;
const ex = (k, dt) => 1 - Math.exp(-dt * k);
const N = 72;                                   // degraus guardados (anel)
// geometria de cada estilo de escada: [subida, profundidade]
const STY = [[0.34, 0.62], [0.5, 0.46], [0.2, 0.92], [0.34, 0.62], [0.34, 0.62]];

export function createBauhausStairs(canvas) {
  const ST = Array.from({ length: N }, () => ({ i: -1, y: 0, z: 0, x: 0, hw: 1.4, d: 0.62, h: 0.34, c: 4, t0: -9, el: 0, life: 1e9, born: 0, dieT: -9, gap: false, tilt: 0, mc: -1, mT: -9, mLife: 1, plat: false }));
  const at = (i) => { const s = ST[((i % N) + N) % N]; return s.i === i ? s : null; };
  let last = null, style = 0, shift = 0, mat = 0, stLife = 1e9, stEl = 0, k3 = 0;
  // o boneco
  const F = { x: 0, y: 0, z: 0, yaw: 0, s: 1, walk: 0, stride: 0.45, armUp: 0, flail: 0, crouch: 0, twist: 0, lean: 0.15, skew: 0, frac: 0, t: 0, cols: [0, 11, 3] };
  const J = newJoints();
  let si = 0, mode = 'stand', a0 = [0, 0, 0], a1 = [0, 0, 0], aT = -9, aDur = 0.3, aH = 0.3, vy = 0, vz = 0, fallT = -9, chute = 0, chuteT = 0;
  let sT = 1, growT = -9, bounce = 0, bT = -9, bEl = 0, body = 0, bodyT = -9, fracT = 0, skewT = 0, sideX = 0, sideT = 0, landT = -9;
  // câmera e parede
  let camAmp = 0, camAmpT = 0, lift = 0, liftT = 0, wob = 0, cK = 0.15;
  let wall = 3, wallN = 4, wallSw = 0, wallEl = 0, wallSk = 0, wallT = -9, wallLife = 1e9, wallSeed = 1;
  const WX = -4.2;                                // a parede, à esquerda da escada (com ar entre as duas)

  function addStep(W, sty, cIdx, life, el, t0) {
    const g = STY[sty], z3 = sty === 3 && (k3++ % 3 === 2), zig = sty === 4 ? (k3++ % 2 ? 0.52 : 0.16) : g[0];
    const i = last ? last.i + 1 : 0, s = ST[((i % N) + N) % N];
    const h = z3 ? 0 : zig, d = z3 ? 1.3 : g[1];
    s.i = i; s.h = h; s.d = d; s.y = (last ? last.y : 0) + h; s.z = (last ? last.z + last.d : -0.31); s.x = (last ? last.x : 0) + shift; s.hw = 1.4;
    s.c = cIdx; s.t0 = t0; s.el = el; s.life = life; s.born = W.t; s.dieT = -9; s.gap = false; s.tilt = 0; s.mc = -1; s.mT = -9; s.plat = false;
    last = s; return s;
  }
  const colorFor = (k, i) => (k ? pickC(R, MATS[k]) : i % 7 === 0 ? [0, 1, 2][(i / 7) % 3 | 0] : 11);   // areia, e um degrau de cor a cada sete
  function ensure(W) { while (!last || last.i < si + 26) addStep(W, style, colorFor(mat, last ? last.i + 1 : 0), stLife, stEl, -9); }
  // refaz a escada a partir do degrau i (os de trás ficam como estão)
  function rebuildFrom(W, i, wave) {
    const base = at(i - 1); if (!base) return;
    last = base;
    for (let j = i; j < i + 26; j++) {
      const old = at(j), born = old ? old.born : W.t;   // o degrau refeito guarda a idade (o DECAY conta desde que ele nasceu)
      const s = addStep(W, style, colorFor(mat, j), stLife, stEl, wave ? W.t + (j - i) * 0.05 : -9); s.i = j; s.born = born;
    }
  }
  // a plataforma do resgate (kick na queda, ou depois de um tempo): a escada recomeça dela
  function platform(W, y, z, x, c) {
    const i = si + 1, s = ST[i % N];
    s.i = i; s.y = y; s.z = z - 1; s.x = x; s.hw = 1.8; s.d = 2.2; s.h = 0.12; s.c = c; s.t0 = W.t; s.el = 0.5; s.life = 1e9; s.born = W.t; s.dieT = -9; s.gap = false; s.tilt = 0; s.mc = -1; s.plat = true;
    last = s; for (let j = i + 1; j < i + 26; j++) addStep(W, style, colorFor(mat, j), stLife, stEl, W.t + (j - i) * 0.04);
    W.counts.platforms++;
    return s;
  }
  const top = (s, out) => { out[0] = s.x; out[1] = s.y; out[2] = s.z + s.d / 2; return out; };
  function startFall(W) { mode = 'fall'; vy = 1.5; vz = 1.2; fallT = W.t; chute = 0; W.counts.falls++; }
  function land(W, s) { si = s.i; mode = 'stand'; F.y = s.y; landT = W.t; bT = W.t; bounce = 0.6; bEl = 0.3; chuteT = 0; W.counts.landings++; }

  const spec = {
    env: [["cream", "black"], ["blue", "cream"], ["black", "yellow"], ["yellow", "black"], ["red", "cream"], ["cream", "blue"], ["black", "red"]], envLight: [0, 3, 5], envDark: [1, 2, 6], maxFigs: 14, figSize: 0.42,
    reset(W) {
      for (const s of ST) s.i = -1;
      last = null; style = 0; shift = 0; mat = 0; stLife = 1e9; stEl = 0; k3 = 0; si = 2;
      ensure(W); const s0 = at(si); top(s0, a0); F.x = a0[0]; F.y = a0[1]; F.z = a0[2];
      mode = 'stand'; aT = -9; vy = vz = 0; chute = chuteT = 0; F.s = sT = 1; growT = -9; bounce = 0; bT = -9; body = 0; bodyT = -9; F.frac = fracT = 0; F.skew = skewT = 0; sideX = sideT = 0; landT = -9;
      camAmp = camAmpT = 0; lift = liftT = 0; wob = 0; cK = 0.15; wall = 3; wallN = 4; wallSw = 0; wallEl = 0; wallSk = 0; wallT = -9; wallLife = 1e9; wallSeed = 1;
      Object.assign(W.counts, { steps: 0, falls: 0, landings: 0, platforms: 0, chutes: 0, gaps: 0, crumbles: 0, grows: 0, walls: 0, marks: 0 });
    },
    kick(W, v, c) {
      const t = W.t;
      if (mode === 'fall') { platform(W, F.y - 1.4, F.z + 0.5 + vz * (chute > 0.5 ? 0.9 : 0.4), F.x, [2, 0, 1][(R() * 3) | 0]); return; }   // o KICK cria uma plataforma embaixo
      const jump = c.sweep, n = jump > 0.6 ? 2 : 1, beat = 60 / (W.bpm || 120);
      if (mode === 'step') { const s = at(si); if (s) { top(s, a0); F.x = a0[0]; F.y = a0[1]; F.z = a0[2]; } }   // termina o passo anterior
      const to = at(si + n);
      sideT = jump > 0.85 ? (R() < 0.5 ? -1 : 1) * 0.6 : 0;            // SWEEP alto: desloca de lado
      a0[0] = F.x; a0[1] = F.y; a0[2] = F.z;
      if (!to || to.gap || to.dieT > 0) {                               // penhasco: ele pisa no vazio
        a1[0] = F.x; a1[1] = F.y; a1[2] = F.z + 0.6; startFall(W); return;
      }
      top(to, a1); si = to.i; mode = 'step'; aT = t; aDur = clamp(beat * 0.55, 0.16, 0.42); aH = (0.18 + jump * 0.7 + v * 0.1) * (n > 1 ? 1.4 : 1);
      // o pouso: marca (COLOR, DECAY), corpo (SHAPE), quique (CONTOUR), degrau torto (DISTORTION)
      to.mc = st5(c.color) ? pickC(R, MATS[st5(c.color)]) : 3; to.mT = t + aDur; to.mLife = ANC(c.decay, [0.25, 0.8, 2.5, 6, 1e9]);
      body = st5(c.shape); bodyT = t + aDur; bEl = c.contour; bT = t + aDur; bounce = (0.25 + 0.5 * v) * (1 + c.contour * 1.8);
      if (c.dist > 0.05) to.tilt = (R() < 0.5 ? -1 : 1) * c.dist * 0.35;
      W.counts.steps++; W.counts.marks++;
    },
    bass(W, v, c) {
      const t = W.t;
      if (mode === 'fall') { chute = 1; chuteT = t; vz += 1.5 + 2 * v; W.counts.chutes++; return; }   // o TONE abre o paraquedas e empurra
      mat = st5(c.color); style = st5(c.shape); shift = (c.sweep > 0.05 ? (Math.sin(t * 0.7) > 0 ? 1 : -1) * c.sweep * 0.22 : 0);
      stEl = c.contour; stLife = ANC(c.decay, [1.6, 4, 12, 40, 1e9]);
      rebuildFrom(W, si + 2, true);
      if (c.dist > 0.05 && R() < 0.35 + c.dist * 0.65) { const g = at(si + 3 + ((R() * 3) | 0)); if (g) { g.gap = true; W.counts.gaps++; } }   // RUPTURA: penhasco
      camAmpT = Math.max(camAmpT, c.sweep); liftT = Math.min(2.5, liftT + 0.5 + 0.6 * v); wob = Math.max(wob, c.dist); cK = ANC(c.decay, [1.2, 0.5, 0.15, 0.05, 0.01]);
    },
    chord(W, v, c) {
      wall = st5(c.color); wallN = 2 + Math.round(c.shape * 5); wallSw = c.sweep; wallEl = c.contour; wallSk = c.dist; wallT = W.t; wallLife = ANC(c.decay, [0.8, 2, 6, 16, 1e9]); wallSeed = 1 + ((R() * 1000) | 0);
      W.counts.walls++;
    },
    snare(W, v, c) {
      const t = W.t, n = 2 + Math.round(c.shape * 10), dir = st5(c.sweep);
      sT = Math.min(2.6, 1.45 + 0.55 * v + (sT - 1) * 0.4); growT = t; W.counts.grows++;
      fracT = c.contour; skewT = c.dist * (R() < 0.5 ? -1 : 1);
      W.shards(F.x, F.y + 1.2 * F.s, F.z, F.cols[0], n, dir, 0.7 + c.contour * 1.6, R() < 0.5 ? -1 : 1, 1, 0.14);
    },
    hatFrom: () => ({ x: F.x + (R() - 0.5) * 5, y: F.y + 2.5 + R() * 2.5, z: F.z + R() * 7 }),
    percAt: () => ({ x: F.x + (R() - 0.5) * 2.4, y: F.y, z: F.z + 1.5 + R() * 4, dir: R() < 0.5 ? -1 : 1, vz: 0.2 }),
    ground: () => F.y,
    axis: () => ({ x: F.x, y: F.y + 1.5 }),
    focus: () => { const s = at(si + 9) || last; return { x: s.x, y: s.y + 1.2, z: s.z + s.d / 2, r: 1.1 }; },   // a janela abre no alto da escada
    update(W, dt, t) {
      ensure(W);
      // degraus que acabam desabam (e viram penhasco)
      for (const s of ST) {
        if (s.i < 0) continue;
        if (s.i < si - 14) { s.i = -1; continue; }
        if (s.dieT < 0 && !s.gap && t - s.born > s.life) { s.dieT = t; W.counts.crumbles++; W.shards(s.x, s.y - s.h / 2, s.z + s.d / 2, s.c, 6, 0, 0.6, 1, 1, 0.16); }
      }
      // o passo
      if (mode === 'step') {
        const k = clamp((t - aT) / aDur, 0, 1), e = easeOut(k);
        F.x = a0[0] + (a1[0] - a0[0]) * e + sideX; F.y = a0[1] + (a1[1] - a0[1]) * e + Math.sin(k * Math.PI) * aH; F.z = a0[2] + (a1[2] - a0[2]) * e;
        F.walk = (F.walk + dt / aDur * 0.5) % 1; F.stride = 0.55;
        if (k >= 1) { mode = 'stand'; landT = t; }
      } else if (mode === 'stand') {
        const s = at(si);
        if (!s || s.gap || (s.dieT > 0 && t - s.dieT > 0.15)) startFall(W);            // o degrau sumiu debaixo dele
        else { top(s, a0); F.x += (a0[0] + sideX - F.x) * ex(8, dt); F.y = a0[1]; F.z += (a0[2] - F.z) * ex(8, dt); }
        F.stride *= Math.exp(-dt * 6); F.walk += (Math.round(F.walk * 2) / 2 - F.walk) * ex(6, dt);
      } else {   // caindo (com ou sem paraquedas)
        const g = chute > 0.5 ? 2.5 : 11;
        vy -= g * dt; if (chute > 0.5) vy = Math.max(vy, -1.3);
        F.y += vy * dt; F.z += vz * dt; vz *= Math.exp(-dt * 0.4);
        chuteT = Math.min(1, chuteT + dt * 2.5 * (chute > 0.5 ? 1 : 0));
        // pousou numa plataforma ou num degrau embaixo dele?
        for (const s of ST) {
          if (s.i < 0 || s.gap || s.dieT > 0) continue;
          if (vy <= 0 && Math.abs(F.z - (s.z + s.d / 2)) < s.d / 2 + 0.1 && F.y <= s.y && F.y > s.y - 0.6 && Math.abs(F.x - s.x) < s.hw) { land(W, s); break; }
        }
        if (mode === 'fall' && t - fallT > (chute > 0.5 ? 4 : 2.2)) { platform(W, F.y - 1.2, F.z + 0.5 + vz * 0.6, F.x, 2); fallT = t; }   // resgate
      }
      sideX += (sideT - sideX) * ex(4, dt); sideT *= Math.exp(-dt * 0.8);
      // corpo: crescer (caixa), pouso (SHAPE do kick), quique (CONTOUR), partes (CONTOUR da caixa), entortar
      sT += (1 - sT) * ex(0.35, dt);
      F.s += (sT - F.s) * ex(5, dt);
      const lb = t - bT;
      F.crouch = mode === 'fall' ? 0.2 : lb >= 0 && lb < 1.6 ? bounce * Math.exp(-lb * (6 - bEl * 3.5)) * Math.abs(Math.cos(lb * (8 + bEl * 10))) * 0.8 : 0;
      const lbd = t - bodyT, bk = lbd >= 0 && lbd < 0.9 ? Math.sin(Math.min(1, lbd / 0.9) * Math.PI) : 0;
      F.twist = body === 2 ? bk * 1.2 : 0;
      if (body === 1) F.crouch = Math.max(F.crouch, bk * 0.9);
      const imp = body === 4 ? 1 - bk * 0.45 : 1;
      F.frac = fracT * 0.5 + (body === 3 ? bk * 0.5 : 0); fracT *= Math.exp(-dt * 1.2);
      F.skew = skewT + (W.vis.geom || 0) * 0.3; skewT *= Math.exp(-dt * 0.5);
      F.flail = mode === 'fall' && chute < 0.5 ? 1 : 0; F.armUp = mode === 'fall' && chute > 0.5 ? 0.95 : mode === 'fall' ? 0.4 : 0;
      F.lean = mode === 'step' ? 0.3 : 0.12; F.t = t; F._imp = imp;
      F.cols[0] = [0, 1, 2][((W.counts.grows || 0) + (W.counts.landings || 0)) % 3];
      // câmera
      camAmp += (camAmpT - camAmp) * ex(0.8, dt); camAmpT *= Math.exp(-dt * cK); lift += (liftT - lift) * ex(1.2, dt); liftT *= Math.exp(-dt * 0.35); wob *= Math.exp(-dt * 0.5);
    },
    camera(W, C) {
      const T = W.T, vis = W.vis, sw = Math.sin(T * 0.13) * (0.35 + camAmp * 1.4), push = (W.speed - 1) * 1.4, r = 3.7 - vis.scale * 1;
      const cx = F.x + 1.7 + Math.sin(sw) * r * 0.4, cz = F.z - r * Math.cos(sw * 0.5) + push, cy = F.y + 1.55 + lift + (F.s - 1) * 1.1 + (wob > 0.01 ? Math.sin(T * 23) * wob * 0.06 : 0);
      lookAt(C, cx, cy, cz, F.x - 0.5, F.y + 1.05 * F.s + lift * 0.5, F.z + 2.6 + push);
      C.f = Math.min(W.S.W, W.S.H) * 0.86; C.bend = 0;
    },
    background(W) {
      const ctx = W.S.ctx, bi = NAMES.indexOf(W.bg);
      ctx.fillStyle = HEX[W.bg]; ctx.fillRect(0, 0, W.S.W, W.S.H);
      // a parede: painéis que acompanham a subida, cada um com a composição do CHORD
      const t = W.t, slope = 0.55, k0 = Math.floor((F.z - 10) / 6), wl = t - wallT;
      if (wallLife < 1e8 && wl > wallLife) { wallLife = 1e9; wall = 3; wallN = 4; wallSw = 0; wallSk = 0; }
      const ent = wallEl > 0.05 && wl < 1.2 ? elastic(clamp(wl / 0.8, 0, 1), wallEl) : clamp(wl / 0.35, 0, 1);
      for (let k = k0; k < k0 + 11; k++) {
        const z0 = k * 6, z1 = z0 + 6, yb0 = z0 * slope - 5, yb1 = z1 * slope - 5, h = 13;
        W.quad(WX, yb0, z0, WX, yb1, z1, WX, yb1 + h, z1, WX, yb0 + h, z0, TONE[bi][W.bg === 'black' ? (k % 2 ? 0 : 1) : (k % 2 ? 1 : 1)]);
        drawPanel(W, k, z0, yb0 + 6.2, slope, ent, t);   // a composição começa acima da linha da escada
      }
    },
    items(W) {
      for (const s of ST) if (s.i >= 0 && s.i > si - 14 && s.i < si + 26) W.push(W.depth(s.x, s.y - s.h / 2, s.z + s.d / 2), 1, s);
      W.push(W.depth(F.x, F.y + 0.9 * F.s, F.z) - 0.05, 2, F);
    },
    draw(W, it) {
      const t = W.t;
      if (it.k === 2) {
        // o paraquedas (um disco e as cordas até as mãos)
        if (mode === 'fall' && chuteT > 0.02) {
          const r = 0.9 * chuteT * F.s, hy = F.y + 2.4 * F.s;
          W.cyl(F.x, hy, F.z, r, 0.09 * F.s, W.col(0));
          mannequin(W, { ...F, s: F.s * (F._imp || 1) }, J);
          W.line(J.haL[0], J.haL[1], J.haL[2], F.x - r * 0.9, hy, F.z, 0.02, HEX.black); W.line(J.haR[0], J.haR[1], J.haR[2], F.x + r * 0.9, hy, F.z, 0.02, HEX.black);
          return;
        }
        mannequin(W, { ...F, s: F.s * (F._imp || 1) }, J);
        return;
      }
      const s = it.o;
      if (s.gap) return;
      let k = 1;
      if (s.t0 > 0) { const a = (t - s.t0) / 0.5; if (a < 0) return; k = a < 1 ? elastic(a, s.el) : 1; }
      if (s.dieT > 0) { k *= Math.max(0, 1 - (t - s.dieT) / 0.35); if (k < 0.02) return; }
      const ci = W.col(s.c), drop = (1 - k) * 2.5, hh = Math.max(0.06, s.h) / 2 + 0.06, wb = wob > 0.01 ? Math.sin(t * 17 + s.i) * wob * 0.04 : 0;
      W.box(s.x, s.y - hh + 0.0 - drop, s.z + s.d / 2, s.hw * k, hh, s.d / 2 * 0.98, wb, 0, s.tilt, ci);
      // a marca do impacto: uma placa na cor do kick, no meio do degrau
      if (s.mc >= 0 && t > s.mT) {
        const a = t - s.mT, life = s.mLife; if (a > life) { s.mc = -1; return; }
        const r = 0.42 * Math.min(1, a / 0.12) * (a > life - 0.3 ? Math.max(0, (life - a) / 0.3) : 1);
        W.box(s.x, s.y + 0.012 - drop, s.z + s.d / 2, r, 0.01, Math.min(r, s.d / 2 * 0.9), 0, 0, s.tilt, W.col(s.mc));
      }
    },
    state() { return { mode, si, scale: +F.s.toFixed(2), chute: +chuteT.toFixed(2), style, mat, wall, wallN, y: +F.y.toFixed(2), gapsAhead: ST.filter((s) => s.i > si && s.gap).length }; },
    count: () => ST.reduce((n, s) => n + (s.i >= 0 ? 1 : 0), 0) + 1,
  };
  // um painel da parede (z0..z0+6, base y0, na inclinação da escada)
  const PX = new Float32Array(8), PY = new Float32Array(8), PZ = new Float32Array(8);
  function rect(W, z0, y0, w, h, slope, col, skew) {
    const x = WX + 0.02; PX[0] = PX[1] = PX[2] = PX[3] = x;
    PZ[0] = z0; PY[0] = y0 + z0 * 0; PZ[1] = z0 + w; PY[1] = y0 + w * slope; PZ[2] = z0 + w + skew; PY[2] = y0 + w * slope + h; PZ[3] = z0 + skew; PY[3] = y0 + h;
    W.poly(PX, PY, PZ, 4, col);
  }
  function drawPanel(W, k, z0, y0, slope, ent, t) {
    const n = wallN, sw = wallSw, sk = wallSk, seed = wallSeed + k * 7, rnd = (j) => { const x = Math.sin(seed * 12.9898 + j * 78.233) * 43758.5453; return x - Math.floor(x); };
    const und = sw > 0.05 ? Math.sin(t * 1.5 + k) * sw * 0.8 : 0, cl = (j) => HEX[NAMES[W.col([0, 1, 2, 3, 0, 1][(j + k) % 6])]];
    const e = ent;
    if (wall === 0) { rect(W, z0 + 1.2, y0 + und, 3.6 * e, 3.6 * e, slope, cl(k), sk); return; }                    // um campo
    if (wall === 1) { for (let j = 0; j < 2; j++) rect(W, z0 + 0.5, y0 + j * 2.4 + und * (j ? -1 : 1), 5 * e, 1.5, slope, cl(j), sk); return; }   // duas faixas
    if (wall === 2) { const w = 5.4 / n; for (let j = 0; j < n; j++) rect(W, z0 + 0.3 + j * w, y0 + und * Math.sin(j), w * 0.45 * e, 3.5 + rnd(j) * 2, slope, cl(j), sk); return; }   // listras
    if (wall === 4) {                                                                                                   // círculos
      for (let j = 0; j < Math.min(n, 4); j++) {
        const cz = z0 + 1.2 + rnd(j) * 3.6, cy = y0 + 1 + rnd(j + 9) * 4 + (cz - z0) * slope + und, r = (0.5 + rnd(j + 3) * 1.1) * e, P = [0, 0, 0];
        if (!W.proj(WX + 0.02, cy, cz, P)) continue;
        W.S.ctx.fillStyle = cl(j); W.S.ctx.beginPath(); W.S.ctx.ellipse(P[0], P[1], r * P[2] * 0.55, r * P[2], sk * 0.6 + (sw > 0.3 ? t * sw : 0), 0, TAU); W.S.ctx.fill();
      }
      return;
    }
    // grade de janelas (Gropius): a parede de vidro da escada
    const cols = Math.max(2, Math.min(5, n)), w = 5.2 / cols;
    for (let r = 0; r < 3; r++) for (let j = 0; j < cols; j++) {
      const lit = rnd(r * 7 + j) > 0.72;
      rect(W, z0 + 0.4 + j * w, y0 + 2 + r * 1.9 + und * (r - 1) * 0.3, w * 0.82 * e, 1.5, slope, lit ? cl(r + j) : TONE[NAMES.indexOf(W.bg)][W.bg === 'black' ? 0 : 2], sk);
    }
  }
  const api = bauhausScene(canvas, spec);
  api.figure = () => F;   // (pro teste: onde está o boneco)
  return api;
}
