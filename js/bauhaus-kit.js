/* KIT DAS EXPERIÊNCIAS BAUHAUS (sessões 9–16) — o que todas têm em comum, pra cada uma só
   desenhar o seu mundo. Mesma API e mesmo motor das outras cenas (FM Engine 2.0):
     hit(papel, força, ctx) · reset · destroy · state · setSpeed · setPerspective · setBpm

   O kit cuida de:
   - palco (resolução adaptativa, laço só com a aba aberta, destroy), câmera 3D e o LFO visual
     (posição, rotação, perspectiva, cor, gravidade, fragmentação — os outros a cena usa em W.vis);
   - HAT (METAL): micropeças — COLOR tipo (cubo, esfera, placa, agulha, cristal) · SHAPE
     angulosidade · SWEEP explosão/chuva/órbita/vórtice/voo · CONTOUR dispersão e vibração ·
     DECAY vida · DISTORTION tremor; a cena diz de onde saem (spec.hatFrom);
   - SNARE: o ambiente muda de cor (COLOR organização: qualquer, claros, escuros, invertido, em
     sequência · DECAY curto volta ao primeiro) e chama a fragmentação da cena (spec.snare);
   - PERC: figuras (pessoas, animais, objetos, símbolos) onde a cena manda (spec.percAt);
   - réplicas de delay/reverb (o mesmo acontecimento, mais fraco), estado e contagens.
   A cena (spec) faz: reset, kick, bass, chord, snare, update, camera, background, items/draw.
   Desenho do mais longe pro mais perto: a cena empurra itens com W.push(profundidade, tipo, obj). */
import {
  HEX, NAMES, TONE, shade, clamp, now, easeOut, easeBack, visibleOn, NEU, PR, st5, ANC, VIS, FIGS, MATS, pickC,
  figProjector, createStage, makeCam, lookAt, toCam, QX, QY, QZ, fillPoly, drawSphere, depthOf, drawCylinder, drawCrystal, drawLine3, WHEEL, makeWipe,
} from './bauhaus-scenes.js';
import { makePieces, boxM, rotM, quad, rollCam, PL, QQ, shardVel, pickEnv, elastic } from './bauhaus-infinito.js';

export { HEX, NAMES, TONE, shade, clamp, now, easeOut, easeBack, visibleOn, NEU, st5, ANC, MATS, pickC, lookAt, toCam, QX, QY, QZ, QQ, PL, fillPoly, depthOf, rotM, elastic, rollCam, WHEEL };

const R = () => Math.random();

export function bauhausScene(canvas, spec) {
  const C = makeCam();
  let persp = 1;
  const ENV = spec.env, EL = spec.envLight || [], ED = spec.envDark || [];
  const pcs = makePieces(spec.maxPieces || 220);
  const MAXIT = spec.maxItems || 1600;
  const IT = Array.from({ length: MAXIT }, () => ({ d: 0, k: 0, o: null, a: 0 }));
  const ordI = [], depA = new Float32Array(MAXIT), BM = new Float32Array(9);
  const P2 = [new Float32Array(16), new Float32Array(16), new Float32Array(16)];
  let envT = -9, envLife = 1e9, figs = null, projFig = null, S = null;
  const wipe = makeWipe();

  const PRA = Array.from({ length: 6 }, () => [0, 0, 0]), PRF = [[0, 1, 2], [5, 4, 3], [0, 1, 4, 3], [1, 2, 5, 4], [2, 0, 3, 5]], PRT = [1, 1, 2, 0, 1];
  const PRD = new Float32Array(5), PRO = [0, 1, 2, 3, 4], PPX = new Float32Array(8), PPY = new Float32Array(8), PPZ = new Float32Array(8);
  const W = {
    C, S: null, t0: now(), t: 0, T: 0, dt: 0, speed: 1, bpm: null, env: 0, envSwap: false, bg: 'cream', fg: 'black', hue: 0, vis: null, counts: {}, n: 0, pcs,
    // cor de uma peça: o LFO de cor desloca a paleta, e a peça nunca some no fundo (as cores além das
    // primárias giram no círculo de Itten; as terras ficam como estão)
    col: (ci) => { if (ci < 5) return visibleOn((((ci + W.hue) % 5) + 5) % 5, W.bg); if (!W.hue) return ci; const k = WHEEL.indexOf(ci); return k < 0 ? ci : WHEEL[(k + W.hue * 2) % 12]; },
    hex: (ci) => HEX[NAMES[ci]],
    push(d, k, o, a = 0) { if (W.n >= MAXIT) return null; const it = IT[W.n++]; it.d = d; it.k = k; it.o = o; it.a = a; return it; },
    depth: (x, y, z) => depthOf(C, x, y, z),
    box(x, y, z, hw, hh, hd, yaw, tilt, roll, ci) { rotM(BM, yaw || 0, tilt || 0, roll || 0); boxM(W.S, C, x, y, z, hw, hh, hd, BM, ci); },
    sphere: (x, y, z, r, ci) => drawSphere(W.S, C, x, y, z, r, ci),
    cyl: (x, y, z, r, h, ci) => drawCylinder(W.S, C, x, y, z, r, h, ci),
    crystal: (x, y, z, r, rot, ci) => drawCrystal(W.S, C, x, y, z, r, rot, ci),
    line: (x0, y0, z0, x1, y1, z1, w, col) => drawLine3(W.S, C, x0, y0, z0, x1, y1, z1, w, col),
    quad: (x0, y0, z0, x1, y1, z1, x2, y2, z2, x3, y3, z3, col) => quad(W.S, C, x0, y0, z0, x1, y1, z1, x2, y2, z2, x3, y3, z3, col),
    // prisma de seção triangular (vela, telhado, rampa): base embaixo, ponta em cima, espessura em z;
    // as 5 faces do mais longe pro mais perto, cada uma com o tom da direção dela
    prism(x, y, z, hw, hh, hd, yaw, ci) {
      const c = Math.cos(yaw || 0), sn = Math.sin(yaw || 0), T = TONE[ci], A = PRA;
      const L = [-hw, hw, 0], H = [-hh, -hh, hh];
      for (let k = 0; k < 6; k++) { const lx = L[k % 3], dz = k < 3 ? -hd : hd; A[k][0] = x + lx * c + dz * sn; A[k][1] = y + H[k % 3]; A[k][2] = z - lx * sn + dz * c; }
      for (let f = 0; f < 5; f++) { const ids = PRF[f]; let mx = 0, my = 0, mz = 0; for (const i of ids) { mx += A[i][0]; my += A[i][1]; mz += A[i][2]; } PRD[f] = depthOf(C, mx / ids.length, my / ids.length, mz / ids.length); }
      PRO.sort((a, b) => PRD[b] - PRD[a]);
      for (const f of PRO) { const ids = PRF[f]; for (let k = 0; k < ids.length; k++) { PPX[k] = A[ids[k]][0]; PPY[k] = A[ids[k]][1]; PPZ[k] = A[ids[k]][2]; } W.poly(PPX, PPY, PPZ, ids.length, T[PRT[f]]); }
    },
    // polígono 3D sólido de até 8 pontos (xs, ys, zs) recortado no plano perto
    poly(xs, ys, zs, n, col) { for (let i = 0; i < n; i++) toCam(C, xs[i], ys[i], zs[i], QQ, i); fillPoly(W.S, C, n, col); },
    // ponto do mundo → tela (px) e escala (px por unidade); null atrás da câmera
    proj(x, y, z, out) { toCam(C, x, y, z, P2, 0); const zc = P2[2][0]; if (zc < C.near) return null; out[0] = W.S.cx + (C.f * P2[0][0]) / zc; out[1] = W.S.cy - (C.f * P2[1][0]) / zc; out[2] = C.f / zc; return out; },
    // chão sólido grande (o horizonte)
    floor(y, col, cx = C.px, cz = C.pz) { quad(W.S, C, cx - 500, y, cz - 500, cx + 500, y, cz - 500, cx + 500, y, cz + 500, cx - 500, y, cz + 500, col); },
    // estilhaços na cor de quem quebrou (direção = SWEEP de quem quebrou)
    shards(x, y, z, ci, n, dir, force, sx, sy, size = 0.14, kind = 0) {
      for (let i = 0; i < n; i++) {
        const p = pcs.add(W.t);
        p.life = 0.7 + R() * 0.8; p.c = ci; p.kind = kind; p.x = x + (R() - 0.5) * 0.4; p.y = y + (R() - 0.5) * 0.4; p.z = z + (R() - 0.5) * 0.4;
        shardVel(p, dir, (2 + R() * 3) * force, sx, sy); p.s = size * (0.6 + R() * 0.8); p.asp = 1 + R();
      }
      W.counts.piecesSent += n;
    },
  };

  // ---------- instrumentos comuns ----------
  function hat(v, c) {
    const t = now(), n = 3 + Math.round(12 * v), kind = st5(c.color), mode = st5(c.sweep), life = ANC(c.decay, [0.35, 0.6, 1, 2, 4]), disp = 1 + c.contour * 1.2;
    const ax = spec.axis ? spec.axis(W) : null;
    for (let i = 0; i < n; i++) {
      const at = spec.hatFrom(W, i), p = pcs.add(t);
      p.kind = kind; p.mode = mode; p.life = life * (0.7 + R() * 0.6); p.asp = 1 + c.shape * 1.5; p.vib = c.contour; p.jit = c.dist;
      p.c = at.c ?? ((R() * 5) | 0); p.x = at.x + (c.pan || 0) * 3; p.y = at.y; p.z = at.z;
      p.vx = (R() - 0.5) * 4 * (0.6 + v) * disp; p.vy = 2 + R() * 4 * (0.5 + v); p.vz = (R() - 0.5) * 4 * disp;
      if (mode === 1) { p.y = at.y + 4 + R() * 3; p.vy = -2 - R() * 2; p.vx *= 0.2; p.vz *= 0.2; }                                   // chuva
      else if (mode === 2) { p.ox = at.x; p.oz = at.z; p.oy = at.y + 0.4 + R(); p.ang = R() * 6.28; p.rad = 0.5 + R() * 1.2 * disp; p.w = 3 + 4 * v; p.vx = 0; p.vy = 0.3; p.vz = 0; } // órbita
      else if (mode === 3) {                                                                                                           // vórtice que vem pra câmera
        p.pl = 1; p.ox = ax ? ax.x : at.x; p.oy = ax ? ax.y : at.y + 1; p.oz = at.z;
        p.ang = Math.atan2(at.y - p.oy, at.x - p.ox); p.rad = Math.hypot(at.x - p.ox, at.y - p.oy) * 0.6 + 1; p.w = 1.5 + 2 * v; p.vx = 0; p.vy = 0; p.vz = -Math.sign(C.fz || 1) * (3 + 3 * v);
      } else if (mode === 4) { const dx = C.px - at.x, dy = C.py - at.y, dz = C.pz - at.z, l = Math.hypot(dx, dy, dz) || 1, sp = 8 + 6 * v; p.vx = (dx / l) * sp; p.vy = (dy / l) * sp + 1; p.vz = (dz / l) * sp; } // voo
      p.s = (0.07 + R() * 0.14 * (0.6 + v)) * (1 + (c.pitch || 0) * 0.4) * (spec.pieceScale || 1);
    }
    W.counts.piecesSent += n;
  }
  function snare(v, c) {
    const org = st5(c.color);
    W.env = pickEnv(org, W.env, ENV.length, EL, ED); W.envSwap = org === 3 ? !W.envSwap : false;
    envT = now(); envLife = ANC(c.decay, [0.35, 0.9, 1e9, 1e9, 1e9]);
    W.counts.snares++;
    spec.snare(W, v, c);
  }
  function perc(v, c) {
    if (!figs) return;
    figs.spawn(c, spec.percAt(W), now());
    W.counts.percs++;
  }
  function echo(type, v, c) {
    W.counts.echoes++;
    if (spec.echo && spec.echo(W, type, v, c)) return;
    if (type === 'kick') spec.kick(W, v * 0.45, c);
    else if (type === 'hat') hat(v * 0.6, c);
    else if (type === 'snare') spec.snare(W, v * 0.4, c);
    else if (type === 'bass') spec.bass(W, v * 0.3, c);
    else if (type === 'chord') spec.chord(W, v * 0.3, c);
    else if (type === 'perc') perc(v, c);
  }
  function hit(type, amount = 1, ctx) {
    const v = clamp(Number.isFinite(+amount) ? +amount : 1, 0, 1);
    const c = ctx || { ...PR(type), v };
    if (c.replica) return echo(type, v, c);
    if (type === 'kick') { W.counts.kicks++; spec.kick(W, v, c); }
    else if (type === 'bass') { W.counts.basses++; spec.bass(W, v, c); }
    else if (type === 'hat') hat(v, c);
    else if (type === 'snare') snare(v, c);
    else if (type === 'chord') { W.counts.chords++; spec.chord(W, v, c); }
    else if (type === 'perc') perc(v, c);
  }
  function reset() {
    W.t0 = now(); pcs.clear(); W.env = 0; W.envSwap = false; envT = -9; envLife = 1e9;
    W.counts = { kicks: 0, basses: 0, chords: 0, snares: 0, percs: 0, echoes: 0, piecesSent: 0 };
    spec.reset(W);
    if (figs) figs.clear(); else figs = FIGS() ? FIGS().swarm({ max: spec.maxFigs || 24, size: spec.figSize || 0.45 }) : null;
  }

  // ---------- quadro ----------
  S = createStage(canvas, (dt, t) => {
    const vis = VIS();
    W.vis = vis; W.dt = dt; W.t = t; W.T = t - W.t0;
    W.hue = vis.hue > 0.2 ? 1 + Math.round(vis.hue * 2) : vis.hue < -0.2 ? 3 + Math.round(vis.hue * 1.5) : 0;
    if (envLife < 1e8 && t - envT > envLife) { envLife = 1e9; W.env = 0; W.envSwap = false; }
    let [bg, fg] = ENV[W.env];
    if (W.envSwap) [bg, fg] = [fg, bg];
    W.bg = bg; W.fg = fg;
    spec.update(W, dt, t);
    spec.camera(W, C);                                     // a cena posiciona a câmera e a lente
    C.f = (C.f / persp) * (1 + vis.persp * 0.4);
    if (vis.pos) { const k = vis.pos * 2; C.px += C.rx * k; C.py += C.ry * k; C.pz += C.rz * k; }
    rollCam(C, vis.rot * 0.35);
    const ctx = S.ctx;
    ctx.lineJoin = 'round'; ctx.lineCap = 'butt'; ctx.lineWidth = 0.8;
    const wk = wipe.track(W.env * 2 + (W.envSwap ? 1 : 0), t);   // a cor nova entra por uma forma (sem piscar a tela)
    if (wk !== null) {
      let [b0, f0] = ENV[wk >> 1]; if (wk & 1) [b0, f0] = [f0, b0];
      W.bg = b0; W.fg = f0; spec.background(W);
      ctx.save(); wipe.clip(S, t); W.bg = bg; W.fg = fg; spec.background(W); ctx.restore();
    } else spec.background(W);
    W.n = 0;
    spec.items(W);
    const grav = (spec.gravity || 12) * (1 + vis.gravity), ground = spec.ground ? spec.ground(W) : 0;
    for (let i = 0; i < pcs.P.length; i++) {
      const p = pcs.P[i]; if (!p.on) continue;
      if (t - p.born > p.life) { p.on = false; continue; }
      pcs.step(p, dt, ground, grav);
      W.push(depthOf(C, p.x, p.y, p.z), -1, p);
    }
    ordI.length = 0;
    for (let i = 0; i < W.n; i++) { ordI.push(i); depA[i] = IT[i].d; }
    ordI.sort((a, b) => depA[b] - depA[a]);
    for (const i of ordI) { const it = IT[i]; if (it.k === -1) pcs.draw(S, C, it.o, t, bg); else spec.draw(W, it); }
    if (spec.overlay) spec.overlay(W);
    if (figs) {
      figs.update(dt, t, ground, PR('perc'));
      if (!projFig) projFig = figProjector(S, C);
      figs.draw(ctx, projFig, [HEX.red, HEX.blue, HEX.yellow, bg === 'black' ? HEX.cream : HEX.black], TONE[3][0], HEX[bg], t);
    }
    if (vis.frag > 0.05 && Math.random() < vis.frag * dt * 12) hat(0.3 * vis.frag, { ...NEU });   // LFO → micropeças entre as notas
  });
  W.S = S;
  reset();
  const state = () => {
    const pieces = pcs.count(), walkers = figs ? figs.active() : 0;
    return { ...W.counts, ...(spec.state ? spec.state(W) : {}), pieces, walkers, objects: (spec.count ? spec.count(W) : 0) + pieces + walkers,
      env: W.env, envSwap: W.envSwap, speed: W.speed, persp, quality: +S.quality.toFixed(2) };
  };
  return {
    hit, reset, canvas, state,
    setSpeed: (x) => { if (Number.isFinite(+x)) W.speed = clamp(+x, 0.2, 3); },
    setPerspective: (x) => { if (Number.isFinite(+x)) persp = clamp(+x, 0.5, 2.5); },
    setBpm: (b) => { if (b > 30 && b < 300) W.bpm = b; },
    destroy: () => { S.destroy(); ordI.length = 0; pcs.clear(); if (figs) figs.clear(); },
  };
}
