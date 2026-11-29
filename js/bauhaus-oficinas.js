/* AS OFICINAS — experiências Bauhaus das sessões 9 a 16 (sobre o kit js/bauhaus-kit.js).
   Cada uma reage às 6 máquinas do Model:Cycles com os 6 knobs (COLOR, SHAPE, SWEEP, CONTOUR,
   DISTORTION, DECAY); hi-hat, figuras da PERC, a cor do ambiente na caixa, réplicas e LFO vêm do kit.
   Só cores chapadas, sem degradê nem neon: a paleta de pigmento do estudo (vermelho tijolo, azul
   profundo, amarelo ocre, preto, creme) e, onde o autor pede, cores além das primárias — o círculo de
   12 tons de Itten, as terras e ocres de Albers, a madeira natural do xadrez de Hartwig.

   09 BALLET TRIÁDICO (Oskar Schlemmer) · 10 PONTO E LINHA (Kandinsky) · 11 HOMENAGEM AO QUADRADO
   (Josef Albers) · 12 XADREZ (Josef Hartwig) · 13 BLOCOS (Alma Buscher) · 14 CÍRCULO CROMÁTICO
   (Johannes Itten) · 15 JOGO DE LUZES (Hirschfeld-Mack) · 16 CONSTELAÇÕES (Josef Albers). */
import { bauhausScene, HEX, NAMES, TONE, clamp, easeOut, st5, ANC, MATS, pickC, lookAt, toCam, QQ, rollCam, elastic, WHEEL } from './bauhaus-kit.js';

const R = () => Math.random();
const TAU = Math.PI * 2;
const ENV7 = [["cream", "black"], ["blue", "cream"], ["black", "yellow"], ["yellow", "black"], ["red", "cream"], ["cream", "blue"], ["black", "red"]];
const LIGHT = [0, 3, 5], DARK = [1, 2, 6];
const ex = (k, dt) => 1 - Math.exp(-dt * k);

// =====================================================================================
// 09 — BALLET TRIÁDICO (Oskar Schlemmer, 1922): bailarinos-escultura (discos, espirais, esferas,
// sinos) num palco sem fim de três cores — amarelo, vermelho, preto, os três atos.
// KICK um passo da coreografia (todos saltam) e entra um bailarino novo lá na frente. COLOR
//      material do figurino · SHAPE o figurino (disco, espiral, esfera, sino, abstrato) · SWEEP
//      o caminho (linha, círculo, diagonal, espiral, livre) · CONTOUR altura e mola do salto ·
//      DISTORTION figurino torto · DECAY quanto tempo o bailarino fica no palco
// BASS pirueta: todos giram; COLOR sentido · SHAPE inclinação · SWEEP a câmera orbita ·
//      CONTOUR rígido → fluido · DISTORTION tremor · DECAY quanto dura
// CHORD a tríade se multiplica (cópias espelhadas) e a companhia forma: COLOR formação (livre,
//      linha, roda, triângulo, grade) · SHAPE proporções · SWEEP a formação gira / ondula / de
//      cabeça pra baixo · CONTOUR braços se estendem e as partes se afastam · DECAY quanto dura
// SNARE os figurinos voam (discos, chapéus) e voltam; CONTOUR alto: o bailarino cai
// =====================================================================================
export function createTriadicBallet(canvas) {
  const MAXD = 26, ZL = 12, TRI = [2, 0, 3];
  const D = Array.from({ length: MAXD }, () => ({
    on: false, x: 0, y: 0, z: 0, hx: 0, hz: 0, type: 0, c: [0, 1, 2], spin: 0, sv: 0, h: 1, w: 1, hT: 1, wT: 1, jT: -9, jA: 0, el: 0,
    life: 1e9, born: 0, dieT: -9, tilt: 0, tiltT: 0, dist: 0, path: 0, ph: 0, phT: 0, form: false, fx: 0, fz: 0, art: 0, gap: 0,
    flipT: -9, flip: 0, det: 0, detT: -9, t0: -9, mt: -9, nt: 0, d1: 0, d2: 0,
  }));
  let camZ = 0, boost = 0, spinK = 1, tiltK = 0.15, camAmp = 0, camAmpT = 0, wob = 0, formT = -9, formLife = 1e9, formAng = 0, formSpin = 0, fcz = 0;
  let wave = 0, waveK = 0.5, artK = 1.1, phK = 6;
  const pathOff = (d, out) => {
    const p = d.ph;
    if (d.path === 1) { out[0] = Math.cos(p) * 1.6; out[1] = Math.sin(p) * 1.6; }
    else if (d.path === 2) { out[0] = Math.sin(p) * 1.8; out[1] = Math.sin(p) * 1.8; }
    else if (d.path === 3) { const r = 0.5 + ((p % TAU) + TAU) % TAU / TAU * 1.7; out[0] = Math.cos(p) * r; out[1] = Math.sin(p) * r; }
    else if (d.path === 4) { out[0] = Math.sin(p * 1.7) * 1.2 + Math.cos(p * 0.6) * 1.5; out[1] = Math.sin(p * 1.3) * 1.2; }
    else { out[0] = Math.sin(p) * 2.2; out[1] = 0; }
    return out;
  };
  const OFF = [0, 0];
  function spawn(W, c, x, z) {
    const d = D.find((q) => !q.on); if (!d) return null;
    const k = st5(c.color), mat = MATS[k], sh = st5(c.shape);
    d.on = true; d.type = sh || ((R() * 5) | 0);
    const i3 = (R() * 3) | 0;
    d.c = mat ? [pickC(R, mat), pickC(R, mat), pickC(R, mat)] : [TRI[i3], (R() * 5) | 0, TRI[(i3 + 1) % 3]];
    d.hx = x; d.hz = z; d.x = x; d.z = z; d.y = 0; d.spin = R() * TAU; d.sv = 0; d.h = d.hT = 1 + (c.pitch || 0) * 0.25; d.w = d.wT = 1;
    d.jT = -9; d.jA = 0; d.el = c.contour; d.life = ANC(c.decay, [3, 8, 25, 60, 1e9]); d.born = W.t; d.dieT = -9;
    d.tilt = d.tiltT = 0; d.dist = c.dist; d.path = st5(c.sweep); d.ph = d.phT = R() * TAU; d.form = false; d.art = 0; d.gap = 0;
    d.flip = 0; d.flipT = -9; d.det = 0; d.detT = -9; d.t0 = W.t; d.mt = -9; d.d1 = R() * 2 - 1; d.d2 = R() * 2 - 1;
    W.counts.entries++;
    return d;
  }
  const near = (a, b) => D.filter((d) => d.on && d.dieT < 0 && d.z > camZ + a && d.z < camZ + b);
  function formPos(f, i, n, out) {
    if (f === 1) { out[0] = (i - (n - 1) / 2) * 1.7; out[1] = 0; }
    else if (f === 2) { const a = (i / Math.max(1, n)) * TAU; out[0] = Math.cos(a) * 4; out[1] = Math.sin(a) * 4; }
    else if (f === 3) { const v = i % 3, a = v * TAU / 3 - Math.PI / 2, k = Math.floor(i / 3); out[0] = Math.cos(a) * (2 + k * 1.2) + (k % 2) * 0.6; out[1] = Math.sin(a) * (2 + k * 1.2); }
    else { out[0] = ((i % 4) - 1.5) * 2.2 + Math.floor(i / 4) * 0.8; out[1] = (Math.floor(i / 4) - 1) * 2.2; }
    return out;
  }
  const spec = {
    env: ENV7, envLight: LIGHT, envDark: DARK, maxFigs: 20,
    reset(W) {
      for (const d of D) d.on = false;
      camZ = 0; boost = 0; spinK = 1; tiltK = 0.15; camAmp = 0; camAmpT = 0; wob = 0; formT = -9; formLife = 1e9; formAng = 0; formSpin = 0; wave = 0; waveK = 0.5; artK = 1.1; phK = 6;
      W.counts.entries = 0; W.counts.steps = 0; W.counts.formations = 0; W.counts.flips = 0; W.counts.undressed = 0;
      for (let i = 0; i < 9; i++) spawn(W, { color: 0, shape: 0, sweep: 0, contour: 0, dist: 0, decay: 0.5 }, (R() - 0.5) * 11, 8 + i * 2.6 + R() * 2);
    },
    kick(W, v, c) {
      const t = W.t, list = near(1.5, 42), k = st5(c.color);
      phK = ANC(c.decay, [14, 9, 6, 3.5, 2]);
      for (const d of list) {
        d.phT += 0.9 + 0.6 * v; d.jT = t; d.jA = (0.22 + 0.3 * v) * (1 + c.contour * 2.5) * d.h; d.el = c.contour;
        if (c.sweep > 0.05) d.path = st5(c.sweep);
        if (c.dist > 0.05) { d.dist = Math.max(d.dist, c.dist); d.tiltT = (R() - 0.5) * c.dist * 0.9; }
        if (k) d.c[(R() * 3) | 0] = pickC(R, MATS[k]);
      }
      const sh = st5(c.shape);
      if (sh && list.length) for (let i = 0; i < 2; i++) { const d = list[(R() * list.length) | 0]; if (d.type !== sh) { d.mt = t; d.nt = sh; } }
      spawn(W, c, (R() - 0.5) * 12 + (c.pan || 0) * 3, camZ + 16 + R() * 20);
      boost = Math.min(1.5, boost + 0.12 * v);
      W.counts.steps++;
    },
    bass(W, v, c) {
      const dir = c.color > 0.5 ? -1 : 1;
      for (const d of D) if (d.on) { d.sv += dir * (3 + 5 * v); if (c.shape > 0.05) d.tiltT = dir * c.shape * 0.55 * (d.d1 > 0 ? 1 : 0.6); }
      spinK = ANC(c.contour, [3, 2, 1.2, 0.6, 0.3]) * ANC(c.decay, [3, 1.8, 1, 0.55, 0.3]);
      camAmpT = c.sweep; wob = Math.max(wob, c.dist); tiltK = ANC(c.decay, [1.2, 0.5, 0.15, 0.05, 0.01]);
      boost = Math.min(2, boost + 0.2 + 0.35 * v);
    },
    chord(W, v, c) {
      const t = W.t, f = st5(c.color), cfg = st5(c.shape), list = near(1, 46);
      // a tríade se multiplica: cópias espelhadas de quem está dançando
      for (let i = 0; i < Math.min(2, list.length); i++) {
        const o = list[(R() * list.length) | 0], d = spawn(W, c, -o.x, o.z + 1.4);
        if (d) { d.type = o.type; d.c[0] = o.c[0]; d.c[1] = o.c[1]; d.c[2] = o.c[2]; d.spin = -o.spin; d.path = o.path; }
      }
      const all = near(1, 46);
      if (f) {
        formT = t; formLife = ANC(c.decay, [0.8, 2, 6, 16, 1e9]); fcz = camZ + 14; formAng = 0; W.counts.formations++;
        all.forEach((d, i) => { d.form = true; formPos(f, i, all.length, OFF); d.fx = OFF[0]; d.fz = OFF[1]; });
      }
      if (cfg) all.forEach((d, i) => { d.hT = cfg === 1 ? 1.5 : cfg === 2 ? 0.7 : cfg === 3 ? 1.1 : i % 2 ? 1.5 : 0.7; d.wT = cfg === 1 ? 0.75 : cfg === 2 ? 1.6 : cfg === 3 ? 1.3 : i % 2 ? 0.8 : 1.4; });
      formSpin = c.sweep * 0.9 * (R() < 0.5 ? -1 : 1); wave = Math.max(wave, Math.max(0, c.sweep - 0.3) * 1.5);
      if (c.sweep > 0.8) all.slice(0, 3).forEach((d) => { d.flipT = t; W.counts.flips++; });
      for (const d of all) { d.art = Math.max(d.art, c.contour); d.gap = Math.max(d.gap, c.contour * 0.8); if (c.dist > 0.05) d.dist = Math.max(d.dist, c.dist); }
      artK = ANC(c.decay, [3, 1.8, 1.1, 0.5, 0.2]); waveK = ANC(c.decay, [1.5, 0.9, 0.5, 0.25, 0.1]);
    },
    snare(W, v, c) {
      const t = W.t, list = near(2, 36).filter((d) => !d.det), n = Math.min(list.length, 1 + Math.round(c.shape * 4)), dir = st5(c.sweep), force = 0.7 + c.contour * 1.6, back = ANC(c.decay, [0.5, 1, 2, 4, 8]);
      for (let i = 0; i < n; i++) {
        const d = list.splice((R() * list.length) | 0, 1)[0];
        d.det = 1; d.detT = t + back; W.counts.undressed++;
        W.shards(d.x, 1.5 * d.h, d.z, d.c[0], 3 + Math.round(3 * v), dir, force, Math.sign(d.x || 1), 1, 0.16);
        W.shards(d.x, 2.1 * d.h, d.z, d.c[1], 2 + Math.round(2 * v), dir, force, Math.sign(d.x || 1), 1, 0.12);
        if (c.contour > 0.6) d.tiltT = (R() < 0.5 ? -1 : 1) * 1.3;   // o bailarino cai
      }
      if (c.dist > 0.05) for (const d of D) if (d.on) d.dist = Math.max(d.dist, c.dist * (0.6 + R() * 0.6));
    },
    hatFrom(W, i) { const l = D.filter((d) => d.on && d.z > camZ + 2); const d = l.length ? l[(R() * l.length) | 0] : null; return d ? { x: d.x, y: d.y + 2 * d.h, z: d.z, c: d.c[i % 3] } : { x: (R() - 0.5) * 8, y: 1.5, z: camZ + 12 }; },
    percAt: () => ({ x: (R() - 0.5) * 12, y: 0, z: camZ + 6 + R() * 14, dir: R() < 0.5 ? -1 : 1, vz: (R() - 0.5) * 0.4 }),
    axis: () => ({ x: 0, y: 1.5 }),
    update(W, dt, t) {
      boost *= Math.exp(-dt * 1.4); camZ += dt * 1.1 * W.speed * (1 + boost);
      camAmp += (camAmpT - camAmp) * ex(0.8, dt); camAmpT *= Math.exp(-dt * tiltK); wob *= Math.exp(-dt * 0.5); wave *= Math.exp(-dt * waveK); formAng += formSpin * dt;
      const vis = W.vis;
      if (formLife < 1e8 && t - formT > formLife) { formLife = 1e9; for (const d of D) if (d.on && d.form) { d.form = false; pathOff(d, OFF); d.hx = d.x - OFF[0]; d.hz = d.z - OFF[1]; } }
      for (const d of D) {
        if (!d.on) continue;
        if (d.z < camZ - 4) { d.on = false; continue; }
        if (d.dieT < 0 && t - d.born > d.life) d.dieT = t;
        if (d.dieT > 0 && t - d.dieT > 0.6) { d.on = false; continue; }
        d.sv *= Math.exp(-dt * spinK); d.spin += (0.35 + d.sv) * dt * W.speed;
        d.ph += (d.phT - d.ph) * ex(phK, dt);
        d.tilt += (d.tiltT - d.tilt) * ex(3, dt); d.tiltT *= Math.exp(-dt * Math.max(0.05, tiltK));
        d.h += (d.hT - d.h) * ex(2, dt); d.w += (d.wT - d.w) * ex(2, dt);
        d.art *= Math.exp(-dt * artK); d.gap *= Math.exp(-dt * artK); d.dist *= Math.exp(-dt * 0.15);
        if (d.det && t > d.detT) { d.det = 0; d.t0 = t; }
        if (d.flipT > 0) { const a = t - d.flipT; d.flip = a < 3 ? Math.min(1, a / 0.6) : Math.max(0, 1 - (a - 3) / 0.6); if (a > 3.6) { d.flipT = -9; d.flip = 0; } }
        pathOff(d, OFF);
        if (d.form) {
          const ca = Math.cos(formAng), sa = Math.sin(formAng), tx = d.fx * ca - d.fz * sa, tz = fcz + d.fx * sa + d.fz * ca;
          d.x += (tx - d.x) * ex(3, dt); d.z += (tz - d.z) * ex(3, dt);
        } else { d.x = d.hx + OFF[0]; d.z = d.hz + OFF[1]; }
        const dur = 0.42, s = (t - d.jT) / dur;
        d.y = s < 1 ? d.jA * 4 * s * (1 - s) : d.el > 0.05 ? d.jA * 0.5 * d.el * Math.exp(-(t - d.jT - dur) * 4) * Math.abs(Math.sin((t - d.jT - dur) * 14)) : 0;
        if (wave > 0.01) d.y += wave * 0.4 * (1 + Math.sin(d.z * 0.5 + t * 4));
        d.mag = vis.magnet;
      }
    },
    camera(W, C) {
      const T = W.T, vis = W.vis, pz = camZ + 9, oa = Math.sin(T * 0.3) * camAmp * 1.2 + Math.sin(T * 0.04) * 0.15, rad = 8.5 - vis.scale * 1.5;
      lookAt(C, Math.sin(oa) * rad + Math.sin(T * 0.06) * 1.2, 2.1 + camAmp * 1.6 * (1 + Math.sin(T * 0.2)), pz - Math.cos(oa) * rad, 0, 1.3, pz);
      C.f = Math.min(W.S.W, W.S.H) * 0.9; C.bend = 0;
    },
    background(W) {
      const ctx = W.S.ctx, bg = W.bg;
      ctx.fillStyle = HEX[bg]; ctx.fillRect(0, 0, W.S.W, W.S.H);
      // o palco: zonas amarelo / vermelho / preto até o horizonte (a caixa gira a ordem)
      for (let k = Math.floor((camZ - 14) / ZL); k * ZL < camZ + 110; k++) {
        const ci = W.col(TRI[(((k + W.env) % 3) + 3) % 3]), z0 = k * ZL, z1 = z0 + ZL;
        W.quad(-9, 0, z0, 9, 0, z0, 9, 0, z1, -9, 0, z1, HEX[NAMES[ci]]);
      }
      W.line(-9, 0.01, camZ - 4, -9, 0.01, camZ + 110, 0.08, TONE[3][0]); W.line(9, 0.01, camZ - 4, 9, 0.01, camZ + 110, 0.08, TONE[3][0]);
    },
    items(W) { for (const d of D) if (d.on) W.push(W.depth(d.x, 1, d.z), 1, d); },
    draw(W, it) {
      const d = it.o, t = W.t, vis = W.vis;
      let sc = d.dieT > 0 ? Math.max(0, 1 - (t - d.dieT) / 0.6) : 1;
      if (d.t0 > 0 && t - d.t0 < 0.5) sc *= elastic(clamp((t - d.t0) / 0.5, 0, 1), d.el);
      if (d.mt > 0) { const q = (t - d.mt) / 0.4; if (q >= 0.5 && d.type !== d.nt) { d.type = d.nt; } if (q >= 1) d.mt = -9; else sc *= Math.abs(1 - 2 * q) * 0.9 + 0.1; }
      if (sc < 0.03) return;
      const H = d.h * sc * 1.25, Wd = d.w * sc * 1.25, sp = d.spin, cs = Math.cos(sp), sn = Math.sin(sp), art = d.art + Math.abs(vis.artic) * 0.8, gap = d.gap + Math.abs(vis.artic) * 0.4;
      const wb = wob > 0.01 ? wob * 0.12 * Math.sin(t * 19 + d.d1 * 10) : 0, sk = vis.geom * 0.3;
      const pt = (lx, ly, lz, out) => {
        let X = (lx * cs + lz * sn) * Wd, Z = (-lx * sn + lz * cs) * Wd, Y = ly * H;
        Y += gap * ly * 0.35;
        X += Math.sin(d.tilt) * Y * 0.55 + (d.dist * d.d1 * 0.25 + sk) * Y + wb; Z += d.dist * d.d2 * 0.2 * Y;
        if (d.flip > 0.001) Y = Y + (5.4 - 2 * Y) * d.flip;
        out[0] = d.x + X; out[1] = d.y + Y; out[2] = d.z + Z; return out;
      };
      const P = [0, 0, 0], c0 = W.col(d.c[0]), c1 = W.col(d.c[1]), c2 = W.col(d.c[2]), dk = W.col(3), ty = d.type;
      // pernas, e os pés apoiados no chão (Schlemmer: o corpo articulado tem apoio)
      if (ty !== 3) for (const s of [-1, 1]) { pt(s * 0.13, 0.36, 0, P); W.box(P[0], P[1], P[2], 0.055 * Wd, 0.36 * H, 0.055 * Wd, -sp, 0, d.tilt * 0.5, dk); pt(s * 0.13, 0.025, 0.06, P); W.box(P[0], P[1], P[2], 0.075 * Wd, 0.025 * H, 0.13 * Wd, -sp, 0, 0, dk); }
      const mask = (hy) => { pt(0, hy, 0.17, P); W.box(P[0], P[1], P[2], 0.12 * Wd, 0.03 * H, 0.025 * Wd, -sp, 0, 0, dk); };   // a máscara: uma viseira na frente da cabeça
      if (ty === 0) {                                   // disco
        pt(0, 1.15, 0, P); W.cyl(P[0], P[1], P[2], 0.26 * Wd, 0.36 * H, c0);
        if (!d.det) { pt(0, 0.86, 0, P); W.cyl(P[0], P[1], P[2], 0.85 * Wd * (1 + d.mag * 0.3), 0.03 * H, c1); }
        if (!d.det) { pt(0, 1.45, 0, P); W.box(P[0], P[1], P[2], 0.55 * Wd * (1 + art), 0.05 * H, 0.05 * Wd, -sp, 0, d.tilt, c2); }
        pt(0, 1.85, 0, P); W.sphere(P[0], P[1], P[2], 0.2 * Math.min(H, Wd), c2); mask(1.86);
        if (!d.det) { pt(0, 2.1, 0, P); W.cyl(P[0], P[1], P[2], 0.32 * Wd, 0.03 * H, c1); }
      } else if (ty === 1) {                            // espiral
        for (let j = 0; j < 6; j++) { const a = j * 1.05; pt(Math.cos(a) * 0.25, 0.75 + j * 0.18, Math.sin(a) * 0.25, P); W.box(P[0], P[1], P[2], 0.12 * Wd, 0.07 * H, 0.12 * Wd, -sp - a, 0, 0, j % 2 ? c1 : c0); }
        if (!d.det) for (const s of [-1, 1]) { pt(s * 0.5 * (1 + art), 1.45, 0, P); W.crystal(P[0], P[1], P[2], 0.16 * H, sp, c2); }
        pt(0, 1.95, 0, P); W.sphere(P[0], P[1], P[2], 0.18 * Math.min(H, Wd), c2); mask(1.96);
        if (!d.det) { pt(0, 2.28, 0, P); W.crystal(P[0], P[1], P[2], 0.14 * H, sp, c0); }
      } else if (ty === 2) {                            // esfera
        pt(0, 1.05, 0, P); W.sphere(P[0], P[1], P[2], 0.5 * Math.min(H, Wd) * (1 + d.mag * 0.2), c0);
        if (!d.det) { pt(0, 1.25, 0, P); W.box(P[0], P[1], P[2], 0.62 * Wd * (1 + art), 0.05 * H, 0.05 * Wd, -sp, 0, d.tilt, c2); }
        pt(0, 1.8, 0, P); W.sphere(P[0], P[1], P[2], 0.2 * Math.min(H, Wd), c1); mask(1.81);
        if (!d.det) { pt(0, 2.02, 0, P); W.cyl(P[0], P[1], P[2], 0.26 * Wd, 0.03 * H, c2); }
      } else if (ty === 3) {                            // sino
        if (!d.det) { pt(0, 0.22, 0, P); W.cyl(P[0], P[1], P[2], 0.7 * Wd, 0.16 * H, c0); }
        pt(0, 0.6, 0, P); W.cyl(P[0], P[1], P[2], 0.5 * Wd, 0.16 * H, c1);
        pt(0, 0.98, 0, P); W.cyl(P[0], P[1], P[2], 0.32 * Wd, 0.16 * H, c0);
        pt(0, 1.35, 0, P); W.cyl(P[0], P[1], P[2], 0.15 * Wd, 0.2 * H, dk);
        if (art > 0.05) for (const s of [-1, 1]) { pt(s * 0.45 * (1 + art), 1.3, 0, P); W.sphere(P[0], P[1], P[2], 0.1 * H, c2); }
        pt(0, 1.75, 0, P); W.sphere(P[0], P[1], P[2], 0.2 * Math.min(H, Wd), c2); mask(1.76);
        if (!d.det) { pt(0, 2.08, 0, P); W.crystal(P[0], P[1], P[2], 0.16 * H, sp, c1); }
      } else {                                          // abstrato
        if (!d.det) { pt(0, 0.78, 0, P); W.box(P[0], P[1], P[2], 0.6 * Wd, 0.03 * H, 0.6 * Wd, -sp, 0.3, 0, c1); }
        pt(0, 1.1, 0, P); W.box(P[0], P[1], P[2], 0.28 * Wd, 0.36 * H, 0.18 * Wd, -sp, 0, d.tilt * 0.6, c0);
        if (!d.det) for (const s of [-1, 1]) { pt(s * 0.45 * (1 + art), 1.25, 0, P); W.box(P[0], P[1], P[2], 0.06 * Wd, 0.3 * H, 0.06 * Wd, -sp, 0, s * 0.6, c2); }
        pt(0, 1.74, 0, P); W.box(P[0], P[1], P[2], 0.16 * Wd, 0.16 * H, 0.16 * Wd, -sp + Math.PI / 4, 0, 0, c1);
      }
    },
    state() {
      const on = D.filter((d) => d.on);
      return { dancers: on.length, types: on.reduce((a, d) => { a[d.type] = (a[d.type] || 0) + 1; return a; }, {}), forming: on.filter((d) => d.form).length, undressedNow: on.filter((d) => d.det).length, flipped: on.filter((d) => d.flip > 0.5).length, camZ: +camZ.toFixed(1) };
    },
    count: () => D.reduce((n, d) => n + (d.on ? 1 : 0), 0),
  };
  return bauhausScene(canvas, spec);
}

// =====================================================================================
// 10 — PONTO E LINHA (Kandinsky, 1926): pontos, linhas e planos em camadas que vão até o
// infinito; a câmera atravessa as composições. Triângulo amarelo, quadrado vermelho, círculo azul.
// KICK nasce um ponto (que cresce em círculo) e as formas perto pulsam. COLOR paleta (0 = as cores
//      de Kandinsky) · SHAPE o que nasce (ponto, triângulo, quadrado, linha, arco) · SWEEP onde
//      (livre, centro, espiral, diagonal, bordas) e deslocamento · CONTOUR crescimento elástico ·
//      DISTORTION deformação · DECAY vida das formas
// BASS uma linha atravessa o espaço (o ponto em movimento) e as camadas giram. COLOR sentido ·
//      SHAPE tipo de linha (reta, zigue-zague, partida, dupla, cruz) · SWEEP trajetória da câmera ·
//      CONTOUR rígido → fluido · DISTORTION tremor · DECAY quanto dura
// CHORD o plano: grandes planos atrás das camadas (multiplicação) e as formas se organizam.
//      COLOR estrutura (planos, grade, anel, diagonal, coluna) · SHAPE proporções · SWEEP giro /
//      onda / espelho · CONTOUR as formas se afastam em profundidade · DECAY quanto dura
// SNARE formas explodem em pontos
// =====================================================================================
export function createPointLine(canvas) {
  const MAXE = 170, MAXL = 10, MAXPL = 12, LZ = 6, FAR = 92, KCOL = [1, 2, 0, 3, 0];
  const E = Array.from({ length: MAXE }, () => ({ on: false, kind: 0, hx: 0, hy: 0, x: 0, y: 0, z: 0, s: 1, sT: 1, asp: 1, rot: 0, rv: 0, c: 0, c2: 0, t0: -9, el: 0, life: 1e9, born: 0, dieT: -9, skew: 0, ox: 0, oy: 0, oxT: 0, oyT: 0, tx: 0, ty: 0, fw: 0, fwT: 0, dz: 0, dzT: 0, pT: -9, pA: 0, j1: 0, j2: 0, layer: 0 }));
  const L = Array.from({ length: MAXL }, () => ({ on: false, kind: 0, z: 0, y: 0, a: 0, t0: 0, dur: 1, hold: 1, c: 3, w: 0.12, dir: 1 }));
  const PLN = Array.from({ length: MAXPL }, () => ({ on: false, round: true, x: 0, y: 0, z: 0, s: 3, c: 0, t0: 0, life: 1e9 }));
  let camZ = 0, boost = 0, layerNext = 1, roll = 0, rollT = 0, rollV = 0, rollK = 1, camAmp = 0, camAmpT = 0, ampK = 0.15, wob = 0, spawnI = 0, holdT = -9, holdLife = 1e9, wave = 0, waveK = 0.5, mirror = 0, mirrorT = 0, sizeMul = 1, sizeMulT = 1;
  const PX = new Float32Array(8), PY = new Float32Array(8), PZ = new Float32Array(8), P = [0, 0, 0];
  function add(W, kind, x, y, z, c, size, t0, el, life) {
    const e = E.find((q) => !q.on); if (!e) return null;
    e.on = true; e.kind = kind; e.hx = x; e.hy = y; e.x = x; e.y = y; e.z = z; e.s = 0; e.sT = size; e.asp = 1; e.rot = R() * TAU; e.rv = 0;
    e.c = c; e.c2 = (c + 1 + ((R() * 4) | 0)) % 5; e.t0 = t0; e.el = el; e.life = life; e.born = t0; e.dieT = -9; e.skew = 0; e.ox = e.oy = e.oxT = e.oyT = 0;
    e.fw = 0; e.fwT = 0; e.dz = 0; e.dzT = 0; e.pT = -9; e.pA = 0; e.j1 = R() * 2 - 1; e.j2 = R() * 2 - 1; e.layer = Math.round(z / LZ);
    return e;
  }
  function genLayer(W, k) {
    const z = k * LZ, n = 3 + ((R() * 4) | 0);
    for (let i = 0; i < n; i++) { const kind = (R() * 5) | 0; add(W, kind, (R() - 0.5) * 10, (R() - 0.5) * 5 + 0.5, z + (R() - 0.5) * 1.5, KCOL[kind] === 0 && kind === 4 ? (R() * 5) | 0 : KCOL[kind], 0.4 + R() * 1.1, -9, 0, 1e9); }
  }
  const visible = (a, b) => E.filter((e) => e.on && e.dieT < 0 && e.z > camZ + a && e.z < camZ + b);
  function placeXY(mode, i, out) {
    if (mode === 1) { out[0] = (R() - 0.5) * 1.2; out[1] = 0.5 + (R() - 0.5) * 1.2; }
    else if (mode === 2) { const a = i * 2.4, r = 0.6 * Math.sqrt((i % 30) + 1); out[0] = Math.cos(a) * r; out[1] = 0.5 + Math.sin(a) * r * 0.6; }
    else if (mode === 3) { const u = R() * 2 - 1; out[0] = u * 5; out[1] = 0.5 + u * 2.4; }
    else if (mode === 4) { out[0] = (R() < 0.5 ? -1 : 1) * (4 + R()); out[1] = R() < 0.5 ? -2.2 : 3; }
    else { out[0] = (R() - 0.5) * 10; out[1] = (R() - 0.5) * 5 + 0.5; }
    return out;
  }
  const spec = {
    env: ENV7, envLight: LIGHT, envDark: DARK, maxItems: 1200, maxFigs: 16,
    reset(W) {
      for (const e of E) e.on = false; for (const l of L) l.on = false; for (const p of PLN) p.on = false;
      camZ = 0; boost = 0; layerNext = 1; roll = 0; rollT = 0; rollV = 0; rollK = 1; camAmp = 0; camAmpT = 0; ampK = 0.15; wob = 0; spawnI = 0; holdT = -9; holdLife = 1e9; wave = 0; waveK = 0.5; mirror = 0; mirrorT = 0; sizeMul = 1; sizeMulT = 1;
      W.counts.born = 0; W.counts.lines = 0; W.counts.planes = 0; W.counts.bursts = 0;
      while (layerNext * LZ < camZ + FAR) genLayer(W, layerNext++);
    },
    kick(W, v, c) {
      const t = W.t, k = st5(c.color), sh = st5(c.shape), mode = st5(c.sweep);
      // o ponto: nasce na próxima camada e cresce (ponto → círculo, ou a forma do SHAPE)
      const zl = (Math.ceil((camZ + 9) / LZ) + ((R() * 2) | 0)) * LZ, n = 1 + Math.round(v);
      for (let i = 0; i < n; i++) {
        placeXY(mode, spawnI++, P);
        const kind = sh, col = k ? pickC(R, MATS[k]) : KCOL[kind] === 0 && kind === 4 ? (R() * 5) | 0 : KCOL[kind];
        const e = add(W, kind, P[0] + (c.pan || 0) * 3, P[1], zl + (R() - 0.5), col, (0.5 + R() * 0.9) * (1 + (c.pitch || 0) * 0.3), t, c.contour, ANC(c.decay, [1.2, 3, 10, 30, 1e9]));
        if (e) { e.skew = c.dist; W.counts.born++; }
      }
      // as formas perto pulsam (impacto e volta) e escorregam (SWEEP) e entortam (DISTORTION)
      for (const e of visible(2, 30)) {
        e.pT = t; e.pA = (0.15 + 0.25 * v) * (1 + c.contour * 1.5); e.el = Math.max(e.el, c.contour);
        if (c.sweep > 0.05) { e.oxT += (R() - 0.5) * 3 * c.sweep; e.oyT += (R() - 0.5) * 1.5 * c.sweep; }
        if (c.dist > 0.05) e.skew = Math.max(e.skew, c.dist * (0.4 + R() * 0.6));
        if (c.decay < 0.2 && e.life > 1e8 && R() < 0.35) { e.life = (t - e.born) + 0.8 + R(); }   // DECAY curto: as formas antigas se dissolvem
      }
      boost = Math.min(1.5, boost + 0.15 * v);
    },
    bass(W, v, c) {
      const t = W.t, dir = c.color > 0.5 ? -1 : 1, l = L.find((q) => !q.on) || L[0];
      // a linha: um ponto em movimento que atravessa o espaço
      l.on = true; l.kind = st5(c.shape); l.z = camZ + 10 + R() * 18; l.y = (R() - 0.5) * 3 + 0.5; l.a = (R() - 0.5) * 0.6; l.t0 = t; l.dur = ANC(c.contour, [0.35, 0.5, 0.7, 1, 1.4]); l.hold = ANC(c.decay, [0.3, 0.8, 1.5, 3, 6]); l.c = 3; l.w = 0.1 + 0.08 * v; l.dir = dir;
      W.counts.lines++;
      rollT += dir * (0.18 + 0.2 * v) * (1 - c.contour); rollV += dir * (0.5 + 0.8 * v) * c.contour;
      rollK = ANC(c.decay, [3, 1.6, 0.8, 0.4, 0.2]);
      camAmpT = c.sweep; wob = Math.max(wob, c.dist); ampK = ANC(c.decay, [1.2, 0.5, 0.15, 0.05, 0.01]);
      boost = Math.min(2, boost + 0.25 + 0.4 * v);
    },
    chord(W, v, c) {
      const t = W.t, f = st5(c.color), cfg = st5(c.shape), list = visible(1, 48);
      holdT = t; holdLife = ANC(c.decay, [0.8, 2, 6, 16, 1e9]);
      if (!f) {        // o plano: grandes planos atrás das próximas camadas (multiplicação)
        for (let i = 0; i < 1 + Math.round(v); i++) { const p = PLN.find((q) => !q.on) || PLN[0]; p.on = true; p.round = R() < 0.5; p.x = (R() - 0.5) * 6; p.y = (R() - 0.5) * 3; p.z = (Math.ceil((camZ + 14) / LZ) + i * 2) * LZ + LZ * 0.45; p.s = 1.4 + R() * 1.8; p.c = (R() * 5) | 0; p.t0 = t; p.life = holdLife; W.counts.planes++; }
      } else {         // estrutura: grade, anel, diagonal, coluna (por camada)
        const byL = {};
        for (const e of list) (byL[e.layer] = byL[e.layer] || []).push(e);
        for (const k in byL) byL[k].forEach((e, i, a) => {
          const n = a.length;
          if (f === 1) { e.tx = ((i % 3) - 1) * 3.2; e.ty = 0.5 + (Math.floor(i / 3) - 0.5) * 2.4; }
          else if (f === 2) { const an = (i / n) * TAU; e.tx = Math.cos(an) * 3.4; e.ty = 0.5 + Math.sin(an) * 2.2; }
          else if (f === 3) { const u = n > 1 ? i / (n - 1) * 2 - 1 : 0; e.tx = u * 4.5; e.ty = 0.5 - u * 2; }
          else { e.tx = 0; e.ty = 0.5 + (i - (n - 1) / 2) * 1.4; }
          e.fwT = 1;
        });
      }
      sizeMulT = cfg === 1 ? 1.7 : cfg === 2 ? 0.55 : cfg === 3 ? 1.2 : 1;
      if (cfg) list.forEach((e, i) => { e.asp = cfg === 3 ? 2.2 : cfg === 4 ? (i % 2 ? 1.8 : 0.6) : 1; });
      for (const e of list) { e.rv = (e.j1 > 0 ? 1 : -1) * c.sweep * 2; e.dzT = (e.j2) * c.contour * 2.6; if (c.dist > 0.05) e.skew = Math.max(e.skew, c.dist); }
      wave = Math.max(wave, Math.max(0, c.sweep - 0.3) * 1.6); waveK = ANC(c.decay, [1.5, 0.9, 0.5, 0.25, 0.1]);
      if (c.sweep > 0.8) mirrorT = mirrorT ? 0 : 1;
    },
    snare(W, v, c) {
      const t = W.t, list = visible(3, 34), n = Math.min(list.length, 1 + Math.round(c.shape * 5)), dir = st5(c.sweep), force = 0.7 + c.contour * 1.6;
      for (let i = 0; i < n; i++) {
        const e = list.splice((R() * list.length) | 0, 1)[0];
        e.dieT = t; W.counts.bursts++;
        W.shards(e.x + e.ox, e.y + e.oy, e.z, e.c, 4 + Math.round(4 * v), dir, force, Math.sign(e.x || 1), Math.sign(e.y || 1), 0.12 + e.s * 0.05);
      }
      if (c.dist > 0.05) for (const e of visible(0, 60)) e.skew = Math.max(e.skew, c.dist * (0.6 + R() * 0.6));
    },
    hatFrom(W, i) { const l = visible(3, 30); const e = l.length ? l[(R() * l.length) | 0] : null; return e ? { x: e.x + e.ox, y: e.y + e.oy, z: e.z, c: e.c } : { x: 0, y: 0.5, z: camZ + 12 }; },
    percAt: () => ({ x: (R() - 0.5) * 10, y: -3.2, z: camZ + 6 + R() * 14, dir: R() < 0.5 ? -1 : 1, vz: (R() - 0.5) * 0.4 }),
    ground: () => -3.2,
    axis: () => ({ x: 0, y: 0.5 }),
    update(W, dt, t) {
      boost *= Math.exp(-dt * 1.3); camZ += dt * 1.6 * W.speed * (1 + boost);
      while (layerNext * LZ < camZ + FAR) genLayer(W, layerNext++);
      rollT += rollV * dt; rollV *= Math.exp(-dt * rollK); roll += (rollT - roll) * ex(3, dt);
      camAmp += (camAmpT - camAmp) * ex(0.8, dt); camAmpT *= Math.exp(-dt * ampK); wob *= Math.exp(-dt * 0.5); wave *= Math.exp(-dt * waveK);
      mirror += (mirrorT - mirror) * ex(2, dt); sizeMul += (sizeMulT - sizeMul) * ex(2, dt);
      if (holdLife < 1e8 && t - holdT > holdLife) { holdLife = 1e9; sizeMulT = 1; for (const e of E) if (e.on) { e.fwT = 0; e.dzT = 0; e.asp = 1; } }
      for (const e of E) {
        if (!e.on) continue;
        if (e.z < camZ - 2) { e.on = false; continue; }
        if (e.dieT < 0 && t - e.born > e.life) e.dieT = t;
        if (e.dieT > 0 && t - e.dieT > 0.5) { e.on = false; continue; }
        e.ox += (e.oxT - e.ox) * ex(2, dt); e.oy += (e.oyT - e.oy) * ex(2, dt); e.fw += (e.fwT - e.fw) * ex(2.5, dt); e.dz += (e.dzT - e.dz) * ex(2, dt);
        e.rot += e.rv * dt; e.rv *= Math.exp(-dt * 0.3); e.skew *= Math.exp(-dt * 0.12);
        e.x = e.hx + (e.tx - e.hx) * e.fw; e.y = e.hy + (e.ty - e.hy) * e.fw;
      }
      for (const p of PLN) if (p.on && (p.z < camZ - 1 || t - p.t0 > p.life)) p.on = false;
      for (const l of L) if (l.on && (t - l.t0 > l.dur * 2 + l.hold || l.z < camZ)) l.on = false;
    },
    camera(W, C) {
      const T = W.T, vis = W.vis, ox = Math.sin(T * 0.05) * 0.8 + camAmp * 2.6 * Math.sin(T * 0.4), oy = 0.4 + Math.sin(T * 0.07) * 0.3 + camAmp * 1.4 * Math.cos(T * 0.33);
      lookAt(C, ox, oy, camZ, ox * 0.3, 0.4 + vis.scale * 0.5, camZ + 10);
      rollCam(C, roll + (wob > 0.01 ? wob * 0.06 * Math.sin(T * 9) : 0));
      C.f = Math.min(W.S.W, W.S.H) * 0.95; C.bend = 0;
    },
    background(W) {
      const ctx = W.S.ctx, bi = NAMES.indexOf(W.bg);
      ctx.fillStyle = HEX[W.bg]; ctx.fillRect(0, 0, W.S.W, W.S.H);
      W.floor(-3.2, TONE[bi][W.bg === 'black' ? 0 : 1], 0, camZ);
      W.line(-60, -3.19, camZ + 6, 60, -3.19, camZ + 6, 0.05, TONE[3][W.bg === 'black' ? 0 : 2]);
    },
    items(W) {
      for (const e of E) if (e.on) W.push(W.depth(e.x, e.y, e.z + e.dz), 1, e);
      for (const p of PLN) if (p.on) W.push(W.depth(p.x, p.y, p.z), 2, p);
      for (const l of L) if (l.on) W.push(W.depth(0, l.y, l.z), 3, l);
    },
    draw(W, it) {
      const t = W.t, vis = W.vis, ctx = W.S.ctx;
      if (it.k === 2) {   // plano grande atrás da camada (cresce do centro)
        const p = it.o, k = easeOut(clamp((t - p.t0) / 0.6, 0, 1)) * (t - p.t0 > p.life - 0.5 ? Math.max(0, (p.t0 + p.life - t) / 0.5) : 1), s = p.s * k;
        if (s < 0.05) return;
        const col = HEX[NAMES[W.col(p.c)]];
        if (p.round) { if (!W.proj(p.x, p.y, p.z, P)) return; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(P[0], P[1], s * P[2], 0, TAU); ctx.fill(); }
        else { for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2; PX[i] = p.x + Math.cos(a) * s * 1.2; PY[i] = p.y + Math.sin(a) * s * 1.2; PZ[i] = p.z; } W.poly(PX, PY, PZ, 4, col); }
        return;
      }
      if (it.k === 3) {   // a linha (o ponto em movimento): desenha-se, fica, recolhe
        const l = it.o, a = t - l.t0, grow = clamp(a / l.dur, 0, 1), back = clamp((a - l.dur - l.hold) / l.dur, 0, 1);
        const x0 = -40 + 80 * back, x1 = -40 + 80 * grow; if (x1 <= x0) return;
        const col = HEX[NAMES[W.col(NAMES.indexOf(W.fg))]], s = Math.sin(l.a), cs = Math.cos(l.a), wb = wob * 0.4 * Math.sin(t * 13);
        const seg = (u0, u1, dy) => W.line((l.dir > 0 ? u0 : -u0) * cs, l.y + u0 * s + dy + wb, l.z, (l.dir > 0 ? u1 : -u1) * cs, l.y + u1 * s + dy + wb, l.z, l.w, col);
        if (l.kind === 1) { let px = x0, py = 0; for (let u = Math.ceil(x0 / 3) * 3; u < x1; u += 3) { const ny = ((u / 3) % 2 ? 1 : -1) * 0.9; seg(px, u, py); px = u; py = ny; } }
        else if (l.kind === 2) { for (let u = x0; u < x1; u += 6) seg(u, Math.min(x1, u + 3.5), 0); }
        else if (l.kind === 3) { seg(x0, x1, 0.35); seg(x0, x1, -0.35); }
        else if (l.kind === 4) { seg(x0, x1, 0); W.line(0, l.y - 3 * grow, l.z, 0, l.y + 3 * grow, l.z, l.w, col); }
        else seg(x0, x1, 0);
        return;
      }
      const e = it.o;
      let k = e.t0 > 0 ? elastic(clamp((t - e.t0) / 0.5, 0, 1), e.el) : 1;
      if (e.dieT > 0) k *= Math.max(0, 1 - (t - e.dieT) / 0.5);
      if (e.pA) { const pa = t - e.pT; if (pa < 1.5) k *= 1 + e.pA * Math.exp(-pa * 4) * Math.cos(pa * 12 * e.el); else e.pA = 0; }
      if (wave > 0.01) k *= 1 + wave * 0.25 * Math.sin(e.z * 0.4 + t * 3);
      const s = e.sT * k * sizeMul * (1 + vis.scale * 0.3) * (1 + Math.abs(vis.magnet) * 0.3 * Math.sin(t * 3 + e.j1 * 3)); if (s < 0.02) return;
      let x = e.x + e.ox, y = e.y + e.oy; const z = e.z + e.dz + Math.abs(vis.artic) * e.j2 * 1.5;
      if (mirror > 0.01) x = x * (1 - 2 * mirror);
      const col = HEX[NAMES[W.col(e.c)]], sk = e.skew + vis.geom * 0.4, rot = e.rot;
      if (e.kind === 0) {
        if (!W.proj(x, y, z, P)) return;
        // Kandinsky (Vários Círculos, Composição VIII): o círculo carrega um halo de outra cor
        if (e.j1 > -0.3) { ctx.fillStyle = HEX[NAMES[W.col(e.c2)]]; ctx.beginPath(); ctx.ellipse(P[0], P[1], s * 0.68 * P[2] * (1 + sk * 0.6), s * 0.68 * P[2] / (1 + sk * 0.6), rot, 0, TAU); ctx.fill(); }
        ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(P[0], P[1], s * 0.5 * P[2] * (1 + sk * 0.6), s * 0.5 * P[2] / (1 + sk * 0.6), rot, 0, TAU); ctx.fill();
        if (s > 0.6) { ctx.fillStyle = HEX[NAMES[W.col(e.c2)]]; ctx.beginPath(); ctx.arc(P[0] + s * 0.08 * P[2], P[1] - s * 0.06 * P[2], s * 0.22 * P[2], 0, TAU); ctx.fill(); }
        return;
      }
      if (e.kind === 3) {   // a linha em feixe (Kandinsky: tensão e direção): três retas finas paralelas
        const L2 = s * 1.6 * e.asp, w = 0.03 + s * 0.015, cr = Math.cos(rot), sr = Math.sin(rot), gx = -sr * w * 2.6, gy = cr * w * 2.6;
        for (let q = -1; q <= 1; q++) W.line(x - cr * L2 * (1 - Math.abs(q) * 0.15) + gx * q, y - sr * L2 + sk * e.j1 + gy * q, z, x + cr * L2 * (1 - Math.abs(q) * 0.15) + gx * q, y + sr * L2 - sk * e.j1 + gy * q, z, w, col);
        return;
      }
      let n;
      if (e.kind === 1) { n = 3; for (let i = 0; i < 3; i++) { const a = rot + i * TAU / 3 - Math.PI / 2; PX[i] = Math.cos(a) * s * 0.75 * e.asp; PY[i] = Math.sin(a) * s * 0.75; } }
      else if (e.kind === 2) { n = 4; for (let i = 0; i < 4; i++) { const a = rot + Math.PI / 4 + i * Math.PI / 2; PX[i] = Math.cos(a) * s * 0.6 * e.asp; PY[i] = Math.sin(a) * s * 0.6; } }
      else { n = 8; for (let i = 0; i < 7; i++) { const a = rot + (i / 6) * Math.PI; PX[i] = Math.cos(a) * s * 0.6 * e.asp; PY[i] = Math.sin(a) * s * 0.6; } PX[7] = 0; PY[7] = 0; }
      for (let i = 0; i < n; i++) { PX[i] += x + sk * PY[i] * (e.j1 > 0 ? 1 : -1) * 0.8; PY[i] += y + sk * e.j2 * 0.2 * (i % 2 ? 1 : -1); PZ[i] = z; }
      W.poly(PX, PY, PZ, n, col);
      // quadrados grandes viram tabuleiro (Kandinsky: os quadriculados da Composição VIII)
      if (e.kind === 2 && s > 0.75) {
        const c2 = HEX[NAMES[W.col(e.c2)]], q = s * 0.3, cr = Math.cos(rot), sr = Math.sin(rot);
        for (const [u, v] of [[-1, 1], [1, -1]]) {
          const cx = x + (u * cr - v * sr) * q * e.asp, cy = y + (u * sr + v * cr) * q;
          for (let i = 0; i < 4; i++) { const a = rot + Math.PI / 4 + i * Math.PI / 2; PX[i] = cx + Math.cos(a) * q * 0.7 * e.asp; PY[i] = cy + Math.sin(a) * q * 0.7; PZ[i] = z - 0.01; }
          W.poly(PX, PY, PZ, 4, c2);
        }
      }
    },
    state() {
      const on = E.filter((e) => e.on);
      return { forms: on.length, kinds: on.reduce((a, e) => { a[e.kind] = (a[e.kind] || 0) + 1; return a; }, {}), linesNow: L.filter((l) => l.on).length, planesNow: PLN.filter((p) => p.on).length, roll: +roll.toFixed(2), mirror: +mirror.toFixed(2), sizeMul: +sizeMul.toFixed(2), camZ: +camZ.toFixed(1) };
    },
    count: () => E.reduce((n, e) => n + (e.on ? 1 : 0), 0) + L.reduce((n, l) => n + (l.on ? 1 : 0), 0) + PLN.reduce((n, p) => n + (p.on ? 1 : 0), 0),
  };
  return bauhausScene(canvas, spec);
}

// =====================================================================================
// 11 — HOMENAGEM AO QUADRADO (Josef Albers, 1950–76): um poço sem fim de quadrados aninhados,
// em degraus, cada um de uma cor; a câmera mergulha nele pra sempre (cada degrau vira o anterior).
// KICK desce um degrau (impacto) e todos os degraus pulsam. COLOR família de cores dos degraus
//      novos · SHAPE a forma (quadrado, losango, octógono, triângulo, hexágono) · SWEEP pra onde
//      os quadrados se deslocam (como nos quadros: pra baixo; pra cima, lados, espiral) · CONTOUR
//      mola da descida · DISTORTION degraus irregulares · DECAY descida curta → longa
// BASS o poço gira. COLOR sentido · SHAPE torção (hélice) · SWEEP trajetória da câmera ·
//      CONTOUR rígido → fluido · DISTORTION tremor · DECAY quanto dura
// CHORD as cores se reorganizam numa onda (de baixo pra cima). COLOR paleta (próxima de Albers,
//      alternada, quentes, frias, sequência) · SHAPE proporção dos degraus · SWEEP giro e, no fim,
//      o poço vira pirâmide · CONTOUR os degraus se afastam · DECAY quanto dura
// SNARE degraus quebram (abre um buraco) e se refazem
// =====================================================================================
export function createAlbersSquare(canvas) {
  const NV = 24, MAXL = 64, S0 = 9;
  // as paletas da série de Albers: tons vizinhos que se transformam um ao lado do outro (amarelos e
  // ocres, terras, cinzas, verdes, azuis) — cores além das primárias, sempre chapadas
  const PALS = [[2, 12, 5, 8], [11, 8, 9, 3], [10, 4, 11, 3], [17, 6, 2, 11], [1, 16, 15, 4]];
  const LV = Array.from({ length: MAXL }, () => ({ j: -9999, c: 0, n: 4, rot: 0, h: 1, skew: 0, pT: -9, pA: 0, mt: -9, nn: 4, nc: 0, wT: -9, pc: 0, revT: 1e9, gone: false, goneT: -9, s1: 0, s2: 0 }));
  let Lf = 0, LfT = 0, LfV = 0, kD = 12, zD = 1, spin = 0, spinV = 0, spinK = 1, twist = 0, twistT = 0, twK = 0.15, camAmp = 0, camAmpT = 0, wob = 0;
  let pal = 0, mat = null, shapeN = 4, offA = Math.PI / 2, offAT = Math.PI / 2, offSpin = 0, ratio = 0.8, ratioT = 0.8, sh = 1, shT = 1, gap = 0, gapK = 1.1, inv = 0, invT = 0, holdT = -9, holdLife = 1e9, hDist = 0;
  const NS = [4, 4, 8, 3, 6], ROT0 = [Math.PI / 4, 0, Math.PI / 8, -Math.PI / 2, 0];
  const lv = (j) => { const o = LV[((j % MAXL) + MAXL) % MAXL]; if (o.j !== j) { o.j = j; o.c = (mat ? pickC(R, mat) : PALS[pal][((j % 4) + 4) % 4]); o.n = shapeN; o.rot = ROT0[NS.indexOf(shapeN)] || 0; o.h = 1 + (hDist ? (R() - 0.5) * hDist * 1.4 : 0); o.skew = 0; o.pT = -9; o.pA = 0; o.mt = -9; o.wT = -9; o.revT = 1e9; o.gone = false; o.s1 = R() * 2 - 1; o.s2 = R() * 2 - 1; } return o; };
  // geometria dos níveis visíveis (recalculada a cada quadro)
  const GX = new Float32Array(NV + 2), GZ = new Float32Array(NV + 2), GY = new Float32Array(NV + 2), GS = new Float32Array(NV + 2), GR = new Float32Array(NV + 2), GJ = new Int32Array(NV + 2);
  let a0 = 0;
  const PX = new Float32Array(8), PY = new Float32Array(8), PZ = new Float32Array(8), SP = [0, 0, 0];
  function geometry(W) {
    a0 = Math.floor(Lf) - 1;
    const r = ratio, H = sh * (1 + (gap + Math.abs(W.vis.artic) * 0.8) * 0.9) * (1 - 2 * inv), mg = Math.abs(W.vis.magnet);   // LFO: articulação afasta os degraus · magnetismo faz respirar
    let y = -H * 1.1 * (1 - Math.pow(r, a0 - Lf)) / (1 - r), x = 0, z = 0;
    for (let i = 0; i < NV + 2; i++) {
      const j = a0 + i, o = lv(j), g = Math.pow(r, j - Lf);
      let pk = 0; if (o.pA) { const pa = W.t - o.pT; if (pa > 0 && pa < 1.4) pk = o.pA * Math.exp(-pa * 4) * Math.cos(pa * (6 + zD * 0)); else if (pa >= 1.4) o.pA = 0; }
      GJ[i] = j; GX[i] = x; GZ[i] = z; GY[i] = y; GS[i] = S0 * g * (1 + pk * 0.08 + mg * 0.12 * Math.sin(W.t * 3 + j * 0.9)); GR[i] = o.rot + spin + twist * (j - Lf) + (o.skew + W.vis.geom * 0.3) * o.s1;
      const st = 1.1 * H * g * o.h * (1 + pk), oa = offA + offSpin * (j - Lf), off = 0.11 * S0 * g * 0.5;
      x += Math.cos(oa) * off + (o.skew + hDist * 0.3) * o.s2 * g * 0.3; z += Math.sin(oa) * off; y -= st;
    }
    // o ponto de fuga do poço (pra onde a câmera olha) fica no centro
    const lim = 0.11 * S0 * Math.pow(r, a0 - Lf) * 0.5 / (1 - r), lx = GX[0] + Math.cos(offA) * lim, lz = GZ[0] + Math.sin(offA) * lim;
    for (let i = 0; i < NV + 2; i++) { GX[i] -= lx; GZ[i] -= lz; }
  }
  function polyPts(i, yy, out) { // vértices do nível i na altura yy → PX/PY/PZ; devolve n
    const o = lv(GJ[i]), n = o.n, Rr = GS[i] * (n === 4 ? Math.SQRT2 : n === 3 ? 1.5 : 1.12);
    for (let k = 0; k < n; k++) { const a = GR[i] + (k / n) * TAU; PX[k] = GX[i] + Math.cos(a) * Rr; PZ[k] = GZ[i] + Math.sin(a) * Rr; PY[k] = yy; }
    return n;
  }
  const HX = new Float32Array(8), HZ = new Float32Array(8);
  const spec = {
    env: [["cream", "black"], ["black", "cream"], ["blue", "cream"], ["yellow", "black"], ["red", "cream"], ["cream", "blue"], ["black", "yellow"]], envLight: [0, 3, 5], envDark: [1, 2, 6], maxFigs: 14, figSize: 0.4,
    reset(W) {
      for (const o of LV) o.j = -9999;
      Lf = 0; LfT = 0; LfV = 0; kD = 12; zD = 1; spin = 0; spinV = 0; spinK = 1; twist = 0; twistT = 0; twK = 0.15; camAmp = 0; camAmpT = 0; wob = 0;
      pal = 0; mat = null; shapeN = 4; offA = offAT = Math.PI / 2; offSpin = 0; ratio = ratioT = 0.8; sh = shT = 1; gap = 0; gapK = 1.1; inv = invT = 0; holdT = -9; holdLife = 1e9; hDist = 0;
      W.counts.dives = 0; W.counts.recolors = 0; W.counts.breaks = 0;
    },
    kick(W, v, c) {
      const t = W.t, k = st5(c.color), s = st5(c.shape), m = st5(c.sweep);
      LfT += 0.6 + 0.4 * v; W.counts.dives++;
      kD = ANC(c.decay, [70, 30, 12, 5, 2.2]); zD = ANC(c.contour, [1, 0.6, 0.35, 0.2, 0.1]);
      for (let i = 0; i < NV; i++) { const o = lv(a0 + i); o.pT = t + i * 0.03; o.pA = (0.25 + 0.3 * v) * (1 + c.contour * 1.5); }
      if (k) { mat = MATS[k]; for (let i = 6; i < 9; i++) { const o = lv(a0 + i); o.wT = t + i * 0.02; o.nc = pickC(R, mat); o.revT = t + ANC(c.decay, [1, 3, 1e9, 1e9, 1e9]); o.pc = o.c; } }
      if (s) { shapeN = NS[s]; for (let i = 5; i < 9; i++) { const o = lv(a0 + i); o.mt = t + i * 0.04; o.nn = NS[s]; } }
      if (m) { offAT = m === 1 ? -Math.PI / 2 : m === 2 ? Math.PI : m === 3 ? 0 : offAT + 1.2; offSpin = m === 4 ? 0.5 : 0; }
      if (c.dist > 0.05) { hDist = Math.max(hDist, c.dist); for (let i = 0; i < NV; i++) { const o = lv(a0 + i); o.h = 1 + (R() - 0.5) * c.dist * 1.4; o.skew = Math.max(o.skew, c.dist * 0.6); } }
    },
    bass(W, v, c) {
      const dir = c.color > 0.5 ? -1 : 1;
      spinV += dir * (0.8 + 1.8 * v); spinK = ANC(c.contour, [2.4, 1.6, 1, 0.6, 0.3]) * ANC(c.decay, [3, 1.8, 1, 0.55, 0.3]);
      twistT = dir * c.shape * 0.35; camAmpT = c.sweep; wob = Math.max(wob, c.dist); twK = ANC(c.decay, [1.2, 0.5, 0.15, 0.05, 0.01]);
      LfT += 0.15 * v;
    },
    chord(W, v, c) {
      const t = W.t, f = st5(c.color), cfg = st5(c.shape);
      W.counts.recolors++; mat = null;
      const NEXT = f === 0 ? PALS[(pal = (pal + 1) % PALS.length)] : f === 1 ? [0, 11, 0, 11] : f === 2 ? [13, 5, 12, 2] : f === 3 ? [15, 1, 16, 10] : [8, 5, 0, 9, 3];
      holdT = t; holdLife = ANC(c.decay, [0.8, 2, 6, 16, 1e9]);
      const wd = ANC(c.decay, [0.006, 0.018, 0.035, 0.06, 0.1]);   // DECAY: a onda de cor passa num estalo → devagar
      for (let i = 0; i < NV; i++) { const o = lv(a0 + i); o.pc = o.c; o.nc = NEXT[((o.j % NEXT.length) + NEXT.length) % NEXT.length]; o.wT = t + (NV - i) * wd; o.revT = holdLife < 1e8 ? t + holdLife + (NV - i) * wd : 1e9; }
      ratioT = cfg === 1 ? 0.7 : cfg === 2 ? 0.88 : 0.8; shT = cfg === 3 ? 1.8 : cfg === 4 ? 0.45 : 1;
      if (c.sweep > 0.05) for (let i = 0; i < NV; i++) { const o = lv(a0 + i); o.rot += (o.j % 2 ? 1 : -1) * c.sweep * 0.5; }
      invT = c.sweep > 0.8 ? 1 - invT : invT;
      gap = Math.max(gap, c.contour); gapK = ANC(c.decay, [3, 1.8, 1.1, 0.5, 0.2]);
      if (c.dist > 0.05) for (let i = 0; i < NV; i++) lv(a0 + i).skew = Math.max(lv(a0 + i).skew, c.dist);
    },
    snare(W, v, c) {
      const t = W.t, n = 1 + Math.round(c.shape * 3), dir = st5(c.sweep), force = 0.7 + c.contour * 1.6, back = ANC(c.decay, [0.5, 1, 2, 4, 8]);
      for (let q = 0; q < n; q++) {
        const i = 3 + ((R() * 10) | 0), o = lv(a0 + i); if (o.gone) continue;
        o.gone = true; o.goneT = t + back; W.counts.breaks++;
        const nn = polyPts(i, GY[i], null);
        for (let k = 0; k < nn; k++) W.shards(PX[k], GY[i], PZ[k], o.c, 2 + Math.round(2 * v), dir, force * Math.max(0.3, GS[i] / S0), Math.sign(PX[k] || 1), 1, 0.12 * Math.max(0.4, GS[i] / 3));
      }
      if (c.dist > 0.05) for (let i = 0; i < NV; i++) lv(a0 + i).skew = Math.max(lv(a0 + i).skew, c.dist * (0.6 + R() * 0.6));
    },
    hatFrom(W, i) { const q = 2 + ((R() * 8) | 0), nn = polyPts(q, GY[q], null), k = (R() * nn) | 0; return { x: PX[k], y: GY[q] + 0.1, z: PZ[k], c: lv(GJ[q]).c }; },
    percAt() { const q = 2 + ((R() * 3) | 0), a = R() * TAU, r = GS[q] * 0.95; return { x: GX[q] + Math.cos(a) * r, y: GY[q], z: GZ[q] + Math.sin(a) * r, dir: R() < 0.5 ? -1 : 1, vz: (R() - 0.5) * 0.6 }; },
    // o chão de cada figura: o degrau em que ela está
    ground: () => (x, z) => { for (let i = NV; i >= 0; i--) { if (Math.max(Math.abs(x - GX[i]), Math.abs(z - GZ[i])) < GS[i]) return GY[i]; } return GY[0]; },
    axis: () => ({ x: 0, y: -4 }),
    update(W, dt, t) {
      LfT += dt * 0.06 * W.speed;                                // o mergulho nunca para (devagar)
      LfV += (kD * (LfT - Lf) - 2 * zD * Math.sqrt(kD) * LfV) * dt; Lf += LfV * dt;
      spinV *= Math.exp(-dt * spinK); spin += (0.05 + spinV) * dt * W.speed;
      twist += (twistT - twist) * ex(1.5, dt); twistT *= Math.exp(-dt * twK);
      camAmp += (camAmpT - camAmp) * ex(0.8, dt); camAmpT *= Math.exp(-dt * twK); wob *= Math.exp(-dt * 0.5);
      offA += (offAT - offA) * ex(1.2, dt); ratio += (ratioT - ratio) * ex(1.5, dt); sh += (shT - sh) * ex(1.5, dt); gap *= Math.exp(-dt * gapK); inv += (invT - inv) * ex(1.2, dt); hDist *= Math.exp(-dt * 0.2);
      if (holdLife < 1e8 && t - holdT > holdLife) { holdLife = 1e9; ratioT = 0.8; shT = 1; }
      for (let i = 0; i < NV + 2; i++) {
        const o = lv(a0 + i);
        if (o.wT > 0 && t >= o.wT) { o.c = o.nc; o.wT = -9; }
        if (o.revT < 1e8 && t >= o.revT) { o.c = o.pc; o.revT = 1e9; }
        if (o.mt > 0 && t >= o.mt) { o.n = o.nn; o.rot = ROT0[NS.indexOf(o.nn)] || 0; o.mt = -9; }
        if (o.gone && t > o.goneT) o.gone = false;
        o.skew *= Math.exp(-dt * 0.15);
        if (wob > 0.01) o.rot += wob * 0.04 * Math.sin(t * 17 + o.s1 * 6);
      }
      geometry(W);
    },
    camera(W, C) {
      const T = W.T, vis = W.vis, oa = Math.sin(T * 0.21) * camAmp * 0.9, rad = 8.5;
      lookAt(C, Math.sin(oa) * rad + Math.sin(T * 0.05) * 0.6, 7.5 + camAmp * 2 * Math.sin(T * 0.17) + vis.scale, -Math.cos(oa) * rad, 0, -7, 0);
      C.f = Math.min(W.S.W, W.S.H) * 0.85; C.bend = 0;
    },
    background(W) {
      const ctx = W.S.ctx;
      ctx.fillStyle = HEX[W.bg]; ctx.fillRect(0, 0, W.S.W, W.S.H);
      // do fundo do poço pra cima: paredes do buraco de cada degrau e o anel (o degrau) com o furo
      for (let i = NV; i >= 0; i--) {
        const o = lv(GJ[i]), y = GY[i];
        if (GS[i] > 70 || y > W.C.py - 0.6) continue;
        if (o.gone) continue;
        const col = HEX[NAMES[W.col(o.c)]], dark = TONE[W.col(o.c)][W.col(o.c) === 3 ? 0 : 2];
        if (i === NV) { const n = polyPts(i, y, null); W.poly(PX, PY, PZ, n, col); continue; }
        const ni = polyPts(i + 1, y, null); for (let k = 0; k < ni; k++) { HX[k] = PX[k]; HZ[k] = PZ[k]; }
        const yb = GY[i + 1];
        // paredes do buraco (só as que olham pra câmera)
        for (let k = 0; k < ni; k++) {
          const k2 = (k + 1) % ni, mx = (HX[k] + HX[k2]) / 2, mz = (HZ[k] + HZ[k2]) / 2, nx = GX[i + 1] - mx, nz = GZ[i + 1] - mz;
          if (nx * (W.C.px - mx) + nz * (W.C.pz - mz) <= 0) continue;
          W.quad(HX[k], y, HZ[k], HX[k2], y, HZ[k2], HX[k2], yb, HZ[k2], HX[k], yb, HZ[k], dark);
        }
        // o anel do degrau (polígono de fora menos o de dentro)
        const no = polyPts(i, y, null);
        const pts = [];
        let ok = true;
        for (let k = 0; k < no && ok; k++) { const p = W.proj(PX[k], y, PZ[k], SP); if (!p) ok = false; else pts.push(p[0], p[1]); }
        for (let k = 0; k < ni && ok; k++) { const p = W.proj(HX[k], y, HZ[k], SP); if (!p) ok = false; else pts.push(p[0], p[1]); }
        if (!ok) continue;
        ctx.fillStyle = col; ctx.beginPath();
        ctx.moveTo(pts[0], pts[1]); for (let k = 1; k < no; k++) ctx.lineTo(pts[k * 2], pts[k * 2 + 1]); ctx.closePath();
        const b = no * 2; ctx.moveTo(pts[b], pts[b + 1]); for (let k = 1; k < ni; k++) ctx.lineTo(pts[b + k * 2], pts[b + k * 2 + 1]); ctx.closePath();
        ctx.fill('evenodd');
      }
    },
    items() {},
    draw() {},
    state() { return { level: +Lf.toFixed(2), spin: +spinV.toFixed(2), twist: +twist.toFixed(2), ratio: +ratio.toFixed(2), inv: +inv.toFixed(2), shapeN, pal, broken: LV.filter((o) => o.gone).length, gap: +gap.toFixed(2) }; },
    count: () => NV,
  };
  return bauhausScene(canvas, spec);
}

// =====================================================================================
// 12 — XADREZ (Josef Hartwig, 1924): as peças geométricas da Bauhaus (o rei é um cubo com um
// cubo girado em cima, o bispo é um X, o cavalo um L) num tabuleiro que vai até o horizonte.
// KICK um lance: peças andam (deslizam ou saltam), capturam, e entra peça nova lá na frente.
//      COLOR cores dos lados · SHAPE que peça entra (peão, torre, cavalo, bispo, dama/rei) ·
//      SWEEP o lance (do tipo da peça, em frente, diagonal, salto em L, espiral) · CONTOUR altura
//      e mola do salto · DISTORTION o tabuleiro ondula e as peças tombam · DECAY lance rápido →
//      lento (e quanto a peça fica)
// BASS a câmera gira em volta. COLOR sentido · SHAPE o tabuleiro se curva no horizonte · SWEEP
//      trajetória · CONTOUR rígido → fluido · DISTORTION tremor · DECAY quanto dura
// CHORD formação: COLOR espelho (cada peça ganha sua gêmea do outro lado), fileiras, diagonal,
//      roda, roque nos cantos · SHAPE proporções · SWEEP as peças giram; no fim o tabuleiro
//      inverte as casas · CONTOUR as partes das peças se separam · DECAY quanto dura
// SNARE peças explodem (xeque-mate)
// =====================================================================================
export function createBauhausChess(canvas) {
  const TS = 2, COLS = 8, MAXP = 44;
  // Hartwig: madeira natural e madeira tingida (areia/ocre e preto), depois as cores da escola
  const PAIRS = [[11, 3], [8, 3], [0, 1], [2, 3], [0, 4], [1, 2]];
  const PC = Array.from({ length: MAXP }, () => ({ on: false, side: 0, type: 0, col: 0, row: 0, x: 0, z: 0, fx: 0, fz: 0, tx: 0, tz: 0, mvT: -9, dur: 0.4, hopA: 0, el: 0, y: 0, life: 1e9, born: 0, dieT: -9, lean: 0, leanT: 0, h: 1, hT: 1, w: 1, wT: 1, art: 0, rot: 0, rv: 0, c: [4, 3], t0: -9, cap: false, vx: 0, vy: 0, vz: 0, s1: 0 }));
  let camZ = 0, boost = 0, camA = 0, camAV = 0, camAK = 1, camAmp = 0, camAmpT = 0, ampK = 0.15, bend = 0, bendT = 0, wob = 0, warp = 0, warpK = 0.3, swap = 0, swapT = 0, mvDur = 0.4, pair = 0, artK = 1.1;
  const cellX = (col) => (col + 0.5) * TS, cellZ = (row) => (row + 0.5) * TS;
  const occ = (col, row) => PC.find((p) => p.on && !p.cap && p.dieT < 0 && p.col === col && p.row === row);
  function spawn(W, c, type, side, col, row) {
    const p = PC.find((q) => !q.on); if (!p || occ(col, row)) return null;
    const k = st5(c.color);
    p.on = true; p.side = side; p.type = type; p.col = col; p.row = row; p.x = p.fx = p.tx = cellX(col); p.z = p.fz = p.tz = cellZ(row); p.mvT = -9; p.y = 0; p.hopA = 0; p.el = c.contour;
    p.life = ANC(c.decay, [3, 8, 25, 60, 1e9]); p.born = W.t; p.dieT = -9; p.lean = p.leanT = 0; p.h = p.hT = 1 + (c.pitch || 0) * 0.3; p.w = p.wT = 1; p.art = 0; p.rot = 0; p.rv = 0;
    p.c = k ? [pickC(R, MATS[k]), pickC(R, MATS[k])] : PAIRS[pair].slice(); p.t0 = W.t; p.cap = false; p.s1 = R() * 2 - 1;
    W.counts.entered++;
    return p;
  }
  const ahead = (a, b) => PC.filter((p) => p.on && !p.cap && p.dieT < 0 && p.z > camZ + a && p.z < camZ + b);
  function move(W, p, dc, dr, c) {
    const col = clamp(p.col + dc, -COLS, COLS - 1), row = p.row + dr;
    if (col === p.col && row === p.row) return;
    const o = occ(col, row);
    if (o && o.side === p.side) return;
    if (o) { o.cap = true; o.vx = (R() - 0.5) * 6; o.vy = 5 + R() * 3; o.vz = 3 + R() * 3; W.shards(o.x, 0.6, o.z, o.c[o.side], 4, st5(c.sweep), 0.8 + c.contour, Math.sign(o.x || 1), 1, 0.15); W.counts.captures++; }
    p.fx = p.x; p.fz = p.z; p.col = col; p.row = row; p.tx = cellX(col); p.tz = cellZ(row); p.mvT = W.t; p.dur = mvDur * (p.type === 2 ? 1.2 : 1);
    p.hopA = (p.type === 2 || p.type === 0 || st5(c.sweep) === 3 ? 0.9 : 0.15) * (1 + c.contour * 2.2); p.el = c.contour;
    W.counts.moves++;
  }
  // o lance: do tipo da peça (SWEEP 0) ou o do SWEEP — em frente, diagonal, salto em L, espiral
  let spiralI = 0;
  function lance(p, m, out) {
    const f = p.side ? -1 : 1, mode = m === 1 ? 1 : m === 2 ? 3 : m === 3 ? 4 : m === 4 ? 6 : [1, 2, 4, 3, 5, 5][p.type];
    if (mode === 1) { out[0] = 0; out[1] = f; }                                                                                   // peão: uma casa
    else if (mode === 2) { const h = R() < 0.4, k = 1 + ((R() * 3) | 0); out[0] = h ? (R() < 0.5 ? -1 : 1) * k : 0; out[1] = h ? 0 : f * k; } // torre: reto
    else if (mode === 3) { const k = 1 + ((R() * 2) | 0); out[0] = (R() < 0.5 ? -1 : 1) * k; out[1] = f * k; }                     // bispo: diagonal
    else if (mode === 4) { const a = R() < 0.5; out[0] = (R() < 0.5 ? -1 : 1) * (a ? 1 : 2); out[1] = f * (a ? 2 : 1); }           // cavalo: L
    else if (mode === 6) { const d = spiralI++ % 4; out[0] = [1, 0, -1, 0][d] * 2; out[1] = [0, 1, 0, -1][d] * 2; }               // espiral
    else { const a = (R() * 8) | 0; out[0] = [1, 1, 0, -1, -1, -1, 0, 1][a]; out[1] = [0, 1, 1, 1, 0, -1, -1, -1][a] * (p.type === 4 ? 2 : 1); } // dama / rei
    return out;
  }
  const MV = [0, 0];
  const spec = {
    env: ENV7, envLight: LIGHT, envDark: DARK, maxFigs: 16,
    reset(W) {
      for (const p of PC) p.on = false;
      camZ = 0; boost = 0; camA = 0; camAV = 0; camAK = 1; camAmp = 0; camAmpT = 0; ampK = 0.15; bend = bendT = 0; wob = 0; warp = 0; warpK = 0.3; swap = swapT = 0; mvDur = 0.4; pair = 0; artK = 1.1;
      W.counts.moves = 0; W.counts.captures = 0; W.counts.entered = 0; W.counts.explosions = 0;
      const n0 = { color: 0, contour: 0, decay: 0.5 };
      for (let i = 0; i < 14; i++) spawn(W, n0, [0, 0, 0, 1, 2, 3, 4, 5][(R() * 8) | 0], i % 2, ((R() * 16) | 0) - 8, 3 + ((R() * 14) | 0));
    },
    kick(W, v, c) {
      const list = ahead(1, 36), n = Math.min(list.length, 1 + Math.round(2 * v)), m = st5(c.sweep);
      mvDur = ANC(c.decay, [0.15, 0.25, 0.4, 0.7, 1.1]);
      for (let i = 0; i < n; i++) { const p = list.splice((R() * list.length) | 0, 1)[0]; lance(p, m, MV); move(W, p, MV[0], MV[1], c); }
      if (c.dist > 0.05) { warp = Math.max(warp, c.dist); for (const p of ahead(0, 50)) p.leanT = (R() - 0.5) * c.dist * 1.2; }
      if (st5(c.color)) for (const p of ahead(1, 40).slice(0, 3)) p.c = [pickC(R, MATS[st5(c.color)]), pickC(R, MATS[st5(c.color)])];
      const sh = st5(c.shape), type = sh ? [0, 0, 1, 2, 3, 4][sh] + (sh === 4 && R() < 0.5 ? 1 : 0) : [0, 0, 0, 1, 2, 3, 4, 5][(R() * 8) | 0];
      spawn(W, c, type, R() < 0.5 ? 0 : 1, ((R() * 16) | 0) - 8 + Math.round((c.pan || 0) * 4), Math.floor((camZ + 22 + R() * 14) / TS));
      boost = Math.min(1.2, boost + 0.1 * v);
    },
    bass(W, v, c) {
      const dir = c.color > 0.5 ? -1 : 1;
      camAV += dir * (0.25 + 0.5 * v) * (1 - c.contour * 0.5); camAK = ANC(c.contour, [2.4, 1.6, 1, 0.6, 0.3]) * ANC(c.decay, [3, 1.8, 1, 0.55, 0.3]);
      bendT = dir * c.shape * 0.5; camAmpT = c.sweep; wob = Math.max(wob, c.dist); ampK = ANC(c.decay, [1.2, 0.5, 0.15, 0.05, 0.01]);
      boost = Math.min(2, boost + 0.2 + 0.3 * v);
    },
    chord(W, v, c) {
      const t = W.t, f = st5(c.color), cfg = st5(c.shape), list = ahead(1, 40), cr = Math.floor((camZ + 16) / TS);
      if (!f) { for (const p of list.slice(0, 6)) { const q = spawn(W, c, p.type, 1 - p.side, -p.col - 1, p.row); if (q) q.c = p.c.slice(); } W.counts.mirrors = (W.counts.mirrors || 0) + 1; }
      else list.forEach((p, i) => {
        const n = list.length; let col, row;
        if (f === 1) { col = (i % 8) - 4; row = cr + (p.side ? 3 : -3) + Math.floor(i / 8) * (p.side ? 1 : -1); }
        else if (f === 2) { col = -6 + i; row = cr - 6 + i; }
        else if (f === 3) { const a = (i / n) * TAU; col = Math.round(Math.cos(a) * 5); row = cr + Math.round(Math.sin(a) * 5); }
        else { const q = i % 4; col = (q % 2 ? 5 : -6) + (i >> 2) % 2; row = cr + (q < 2 ? -5 : 5) + ((i >> 3) % 2); }
        if (!occ(col, row)) { p.fx = p.x; p.fz = p.z; p.col = col; p.row = row; p.tx = cellX(col); p.tz = cellZ(row); p.mvT = t; p.dur = 0.6; p.hopA = 0.3; }
      });
      if (cfg) list.forEach((p, i) => { p.hT = cfg === 1 ? 1.9 : cfg === 2 ? 0.55 : cfg === 3 ? 1.4 : i % 2 ? 1.8 : 0.6; p.wT = cfg === 2 ? 1.5 : cfg === 3 ? 1.4 : 1; });
      for (const p of list) { p.rv = (p.s1 > 0 ? 1 : -1) * c.sweep * 3; p.art = Math.max(p.art, c.contour); if (c.dist > 0.05) p.leanT = (R() - 0.5) * c.dist; }
      if (c.sweep > 0.8) swapT = 1 - swapT;
      artK = ANC(c.decay, [3, 1.8, 1.1, 0.5, 0.2]);
      if (c.decay < 0.2) for (const p of list) { p.hT = 1; p.wT = 1; }
    },
    snare(W, v, c) {
      const t = W.t, list = ahead(3, 30), n = Math.min(list.length, 1 + Math.round(c.shape * 3)), dir = st5(c.sweep), force = 0.7 + c.contour * 1.6;
      for (let i = 0; i < n; i++) { const p = list.splice((R() * list.length) | 0, 1)[0]; p.dieT = t; W.counts.explosions++; W.shards(p.x, 0.5 * p.h, p.z, p.c[p.side], 6 + Math.round(4 * v), dir, force, Math.sign(p.x || 1), 1, 0.16); }
      pair = (pair + 1) % PAIRS.length;
      if (c.dist > 0.05) { warp = Math.max(warp, c.dist); for (const p of ahead(0, 50)) p.leanT = (R() - 0.5) * c.dist * 1.4; }
    },
    hatFrom(W, i) { const l = ahead(2, 30); const p = l.length ? l[(R() * l.length) | 0] : null; return p ? { x: p.x, y: 1.1 * p.h, z: p.z, c: p.c[p.side] } : { x: 0, y: 0.5, z: camZ + 12 }; },
    percAt: () => ({ x: (R() - 0.5) * 14, y: 0, z: camZ + 6 + R() * 16, dir: R() < 0.5 ? -1 : 1, vz: (R() - 0.5) * 0.5 }),
    axis: () => ({ x: 0, y: 1 }),
    update(W, dt, t) {
      boost *= Math.exp(-dt * 1.4); camZ += dt * 1.0 * W.speed * (1 + boost);
      camAV *= Math.exp(-dt * camAK); camA += camAV * dt; camA *= Math.exp(-dt * 0.08);
      camAmp += (camAmpT - camAmp) * ex(0.8, dt); camAmpT *= Math.exp(-dt * ampK); bend += (bendT - bend) * ex(1.2, dt); bendT *= Math.exp(-dt * ampK); wob *= Math.exp(-dt * 0.5);
      warp *= Math.exp(-dt * warpK); swap += (swapT - swap) * ex(2, dt);
      for (const p of PC) {
        if (!p.on) continue;
        if (p.z < camZ - 4) { p.on = false; continue; }
        if (p.cap) { p.vy -= 14 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.rot += 6 * dt; if (p.y < -6) p.on = false; continue; }
        if (p.dieT < 0 && t - p.born > p.life) p.dieT = t;
        if (p.dieT > 0 && t - p.dieT > 0.5) { p.on = false; continue; }
        if (p.mvT > 0) {
          const s = clamp((t - p.mvT) / p.dur, 0, 1), e = easeOut(s);
          p.x = p.fx + (p.tx - p.fx) * e; p.z = p.fz + (p.tz - p.fz) * e; p.y = p.hopA * 4 * s * (1 - s);
          if (s >= 1) { const b = t - p.mvT - p.dur; p.y = p.el > 0.05 ? p.hopA * 0.4 * p.el * Math.exp(-b * 5) * Math.abs(Math.sin(b * 16)) : 0; if (b > 1.5) p.mvT = -9; }
        }
        p.lean += (p.leanT - p.lean) * ex(3, dt); p.leanT *= Math.exp(-dt * 0.4);
        p.h += (p.hT - p.h) * ex(2, dt); p.w += (p.wT - p.w) * ex(2, dt); p.art *= Math.exp(-dt * artK); p.rot += p.rv * dt; p.rv *= Math.exp(-dt * 0.6);
      }
    },
    camera(W, C) {
      const T = W.T, vis = W.vis, pz = camZ + 13, a = camA + Math.sin(T * 0.25) * camAmp * 0.9 + Math.sin(T * 0.03) * 0.12, rad = 14 - vis.scale * 2;
      lookAt(C, Math.sin(a) * rad, 5 + camAmp * 2 * Math.sin(T * 0.19 + 1), pz - Math.cos(a) * rad, 0, 0, pz);
      C.f = Math.min(W.S.W, W.S.H) * 0.9; C.bend = Math.abs(bend) > 0.01 ? bend * 0.5 : 0;
    },
    background(W) {
      const ctx = W.S.ctx;
      ctx.fillStyle = HEX[W.bg]; ctx.fillRect(0, 0, W.S.W, W.S.H);
      const [la, da] = PAIRS[(pair + W.env) % PAIRS.length], li = W.col(swap > 0.5 ? da : la), di = W.col(swap > 0.5 ? la : da);
      const light = HEX[NAMES[li]], dark = HEX[NAMES[di === li ? (li === 3 ? 4 : 3) : di]];
      const pz = camZ + 13, r0 = Math.floor((pz - 30) / TS), r1 = Math.floor((pz + 44) / TS), T = W.T, wp = warp + Math.abs(W.vis.geom) * 0.5;
      if (wp < 0.02) W.quad(-COLS * TS, 0, r0 * TS, COLS * TS, 0, r0 * TS, COLS * TS, 0, r1 * TS, -COLS * TS, 0, r1 * TS, light);
      for (let r = r0; r < r1; r++) for (let col = -COLS; col < COLS; col++) {
        const dk = ((r + col) & 1) === 0;
        if (!dk && wp < 0.02) continue;
        const x0 = col * TS, z0 = r * TS, y = wp > 0.02 ? wp * 0.45 * Math.sin(col * 0.9 + r * 0.7 + T * 2) : 0.003;
        W.quad(x0, y, z0, x0 + TS, y, z0, x0 + TS, y, z0 + TS, x0, y, z0 + TS, dk ? dark : light);
      }
    },
    items(W) { for (const p of PC) if (p.on) W.push(W.depth(p.x, 0.5, p.z), 1, p); },
    draw(W, it) {
      const p = it.o, t = W.t, vis = W.vis;
      let sc = p.dieT > 0 ? Math.max(0, 1 - (t - p.dieT) / 0.5) : 1;
      if (p.t0 > 0 && t - p.t0 < 0.5) sc *= elastic(clamp((t - p.t0) / 0.5, 0, 1), p.el);
      if (sc < 0.03) return;
      const H = p.h * sc, Wd = p.w * sc, ci = W.col(p.c[p.side]), ci2 = W.col(p.c[1 - p.side]), wb = wob > 0.01 ? wob * 0.1 * Math.sin(t * 21 + p.s1 * 9) : 0;
      const x = p.x + wb, z = p.z, y0 = p.y, lean = p.lean + (p.cap ? p.rot : 0), rot = p.rot, art = p.art + Math.abs(vis.artic) * 0.8, mg = 1 + Math.abs(vis.magnet) * 0.25;
      const top = (hy) => x + Math.sin(lean) * hy;
      const ty = p.type;
      if (ty === 0) { W.box(x, y0 + 0.3 * H, z, 0.3 * Wd, 0.3 * H, 0.3 * Wd, rot, 0, lean, ci); return; }
      if (ty === 1) { W.box(x, y0 + 0.5 * H, z, 0.45 * Wd, 0.5 * H, 0.45 * Wd, rot, 0, lean, ci); W.box(top(1.05 * H), y0 + (1.08 + art * 0.5) * H, z, 0.47 * Wd, 0.08 * H, 0.47 * Wd, rot, 0, lean, ci2); return; }
      if (ty === 2) { W.box(x, y0 + 0.4 * H, z, 0.4 * Wd, 0.4 * H, 0.4 * Wd, rot, 0, lean, ci); W.box(top(0.95 * H) + 0.18 * Wd * Math.cos(rot), y0 + (0.98 + art * 0.6) * H, z - 0.18 * Wd * Math.sin(rot), 0.28 * Wd, 0.28 * H, 0.28 * Wd, rot + Math.PI / 4, 0.5, lean, ci); return; }
      if (ty === 3) { for (const s of [-1, 1]) W.box(x, y0 + 0.55 * H, z, 0.5 * Wd * mg, 0.55 * H, 0.08 * Wd, rot + s * Math.PI / 4, 0, lean, ci); if (art > 0.05) W.sphere(top(1.2 * H), y0 + (1.2 + art * 0.6) * H, z, 0.12 * H, ci2); return; }
      W.box(x, y0 + 0.45 * H, z, 0.42 * Wd, 0.45 * H, 0.42 * Wd, rot, 0, lean, ci);
      if (ty === 4) W.sphere(top(1.15 * H), y0 + (1.18 + art * 0.6) * H, z, 0.3 * Math.min(H, Wd) * mg, ci);
      else W.box(top(1.15 * H), y0 + (1.15 + art * 0.6) * H, z, 0.28 * Wd, 0.28 * H, 0.28 * Wd, rot + Math.PI / 4, 0, lean, ci);
    },
    state() { const on = PC.filter((p) => p.on); return { pieces64: on.length, types: on.reduce((a, p) => { a[p.type] = (a[p.type] || 0) + 1; return a; }, {}), warp: +warp.toFixed(2), swap: +swap.toFixed(2), bend: +bend.toFixed(2), pair, camA: +camA.toFixed(2), tall: on.filter((p) => p.h > 1.2).length, camZ: +camZ.toFixed(1) }; },
    count: () => PC.reduce((n, p) => n + (p.on ? 1 : 0), 0),
  };
  return bauhausScene(canvas, spec);
}

// =====================================================================================
// 13 — BLOCOS (Alma Siedhoff-Buscher, jogo de montar de 1923): blocos de brinquedo (vigas,
// cilindros, prismas, arcos, esferas) montam um navio, uma torre, uma ponte, uma figura; pronta,
// a construção segue numa fila que vai até o horizonte e a próxima começa.
// KICK um bloco cai no lugar (impacto). COLOR cores dos blocos · SHAPE tipo de bloco (o do
//      desenho, vigas, cilindros, prismas, esferas) · SWEEP de onde vem (de cima, do lado, em
//      espiral, arremessado, brotando da mesa) · CONTOUR quique ao pousar · DISTORTION blocos tortos
//      e a construção tomba · DECAY quantos blocos até a construção ficar pronta e seguir
// BASS a mesa gira. COLOR sentido · SHAPE a fila se curva · SWEEP trajetória da câmera · CONTOUR
//      rígido → fluido · DISTORTION tremor · DECAY quanto dura
// CHORD a construção (e a fila) vira outra: COLOR desenho (o próximo, navio, torre, ponte,
//      figura) · SHAPE escala · SWEEP giro e, no fim, de cabeça pra baixo · CONTOUR vista
//      explodida (os blocos se afastam) · DECAY quanto dura
// SNARE os blocos de cima desabam e depois voltam
// =====================================================================================
export function createBuildingBlocks(canvas) {
  const MAXC = 12, MAXB = 16, SP = 6.5;
  // desenhos: [tipo, x, y, z, meia-largura, meia-altura, meia-profundidade, cor]; tipo 0 viga, 1 cilindro, 2 prisma, 3 arco, 4 esfera
  const TPL = [
    [[0, 0, 0.25, 0, 1.5, 0.25, 0.45, 1], [2, 1.75, 0.3, 0, 0.3, 0.3, 0.45, 0], [0, -0.9, 0.7, 0, 0.45, 0.2, 0.35, 2], [1, 0.2, 1.4, 0, 0.08, 0.9, 0.08, 3], [2, 0.55, 1.3, 0, 0.45, 0.45, 0.05, 4], [0, 0.2, 2.4, 0, 0.18, 0.1, 0.05, 0], [4, -0.9, 1.1, 0, 0.18, 0.18, 0.18, 0], [0, -1.6, 0.6, 0, 0.12, 0.12, 0.35, 3]],
    [[0, 0, 0.35, 0, 0.6, 0.35, 0.6, 3], [1, 0, 1.05, 0, 0.45, 0.35, 0.45, 0], [0, 0, 1.7, 0, 0.4, 0.3, 0.4, 2], [3, 0, 2.35, 0, 0.45, 0.35, 0.3, 1], [1, 0, 2.95, 0, 0.25, 0.25, 0.25, 4], [4, 0, 3.45, 0, 0.25, 0.25, 0.25, 0], [2, 0, 3.95, 0, 0.25, 0.25, 0.25, 2], [0, 0.75, 0.25, 0, 0.15, 0.25, 0.15, 1]],
    [[0, -1.3, 0.55, 0, 0.25, 0.55, 0.45, 3], [0, 1.3, 0.55, 0, 0.25, 0.55, 0.45, 3], [0, 0, 1.25, 0, 1.6, 0.15, 0.5, 0], [3, 0, 0.55, 0, 0.8, 0.55, 0.4, 2], [2, -2.1, 0.3, 0, 0.35, 0.3, 0.45, 1], [2, 2.1, 0.3, 0, 0.35, 0.3, 0.45, 1], [1, -1.3, 1.7, 0, 0.12, 0.3, 0.12, 4], [1, 1.3, 1.7, 0, 0.12, 0.3, 0.12, 4]],
    [[0, -0.22, 0.5, 0, 0.14, 0.5, 0.14, 3], [0, 0.22, 0.5, 0, 0.14, 0.5, 0.14, 3], [0, 0, 1.4, 0, 0.42, 0.42, 0.25, 0], [0, -0.75, 1.5, 0, 0.32, 0.1, 0.1, 2], [0, 0.75, 1.5, 0, 0.32, 0.1, 0.1, 2], [4, 0, 2.1, 0, 0.26, 0.26, 0.26, 4], [1, 0, 2.5, 0, 0.3, 0.06, 0.3, 1], [2, 0, 0.95, 0.3, 0.2, 0.2, 0.05, 1]],
  ];
  const CN = Array.from({ length: MAXC }, () => ({ on: false, z: 0, zT: 0, x: 0, yaw: 0, tpl: 0, nB: 8, n: 0, sc: 1, scT: 1, ysc: 1, yscT: 1, inv: 0, invT: 0, art: 0, skew: 0, lean: 0, cur: false,
    B: Array.from({ length: MAXB }, () => ({ on: false, type: 0, c: 0, x: 0, y: 0, z: 0, hw: 0.3, hh: 0.3, hd: 0.3, tx: 0, ty: 0, tz: 0, sx: 0, sy: 0, sz: 0, mv: -9, t0: -9, from: 0, el: 0, ox: 0, oz: 0, rot: 0, fall: false, vx: 0, vy: 0, vz: 0, fx: 0, fy: 0, fz: 0, backT: -9 })) }));
  let moveDur = 0.6, bench = 8, spinA = 0, spinV = 0, spinK = 1, bend = 0, bendT = 0, bK = 0.15, camAmp = 0, camAmpT = 0, wob = 0, tplNext = 0, holdT = -9, holdLife = 1e9, artK = 1.1, nPer = 8, matK = 0, typeSub = 0, fromM = 0;
  let cur = null;
  function startConstruction(W) {
    const c = CN.find((q) => !q.on) || CN.reduce((a, b) => (a.z > b.z ? a : b));
    c.on = true; c.cur = true; c.z = c.zT = bench; c.x = 0; c.yaw = 0; c.tpl = tplNext; tplNext = (tplNext + 1) % TPL.length; c.n = 0; c.nB = Math.min(MAXB, nPer);
    c.sc = c.scT = 1; c.ysc = c.yscT = 1; c.inv = c.invT = 0; c.art = 0; c.skew = 0; c.lean = 0;
    for (const b of c.B) b.on = false;
    cur = c; W.counts.constructions++;
  }
  function ship(W) {
    // pronta: segue pra fila (as outras andam uma casa pra trás) e começa outra
    for (const c of CN) if (c.on && !c.cur) c.zT += SP;
    if (cur) { cur.cur = false; cur.zT = bench + SP; cur.yaw = spinA; }
    W.counts.shipped++;
    startConstruction(W);
  }
  function slotOf(c, i, out) { const T = TPL[c.tpl], s = T[i % T.length], k = Math.floor(i / T.length); out[0] = s[1] + k * 0.25; out[1] = s[2] + k * 0.9; out[2] = s[3]; return s; }
  const SL = [0, 0, 0];
  function place(W, c, v, k) {
    if (c.n >= c.nB) return null;
    const i = c.n++, b = c.B[i], s = slotOf(c, i, SL);
    b.on = true; b.type = typeSub ? typeSub - 1 : s[0]; b.c = k.mat ? pickC(R, k.mat) : s[7]; b.hw = s[4]; b.hh = s[5]; b.hd = s[6];
    if (typeSub === 4) { b.hw = b.hh = b.hd = Math.max(0.15, Math.min(s[4], s[5], 0.4)); }
    b.tx = SL[0]; b.ty = SL[1]; b.tz = SL[2]; b.x = b.tx; b.y = b.ty; b.z = b.tz; b.mv = -9; b.t0 = W.t; b.from = fromM; b.el = k.contour; b.rot = (R() - 0.5) * k.dist * 0.8; b.ox = (R() - 0.5) * k.dist * 0.6; b.oz = (R() - 0.5) * k.dist * 0.4; b.fall = false;
    return b;
  }
  const spec = {
    env: ENV7, envLight: LIGHT, envDark: DARK, maxFigs: 14,
    reset(W) {
      for (const c of CN) c.on = false;
      moveDur = 0.6; spinA = 0; spinV = 0; spinK = 1; bend = bendT = 0; bK = 0.15; camAmp = camAmpT = 0; wob = 0; tplNext = 0; holdT = -9; holdLife = 1e9; artK = 1.1; nPer = 8; matK = 0; typeSub = 0; fromM = 0;
      W.counts.blocks = 0; W.counts.constructions = 0; W.counts.shipped = 0; W.counts.tumbles = 0;
      // a fila já existe (o que foi montado antes) e uma construção começa
      for (let q = 3; q >= 1; q--) { startConstruction(W); const c = cur; for (let i = 0; i < c.nB; i++) place(W, c, 1, { mat: null, contour: 0, dist: 0 }); c.cur = false; c.z = c.zT = bench + q * SP; for (const b of c.B) b.t0 = -9; }
      startConstruction(W);
      for (let i = 0; i < 2; i++) { const b = place(W, cur, 1, { mat: null, contour: 0, dist: 0 }); if (b) b.t0 = -9; }
    },
    kick(W, v, c) {
      matK = st5(c.color); typeSub = st5(c.shape); fromM = st5(c.sweep); nPer = Math.round(ANC(c.decay, [3, 5, 8, 11, 14]));
      if (!cur) startConstruction(W);
      cur.nB = Math.max(cur.n, Math.min(MAXB, nPer));
      if (cur.n >= cur.nB) ship(W);
      const b = place(W, cur, v, { mat: matK ? MATS[matK] : null, contour: c.contour, dist: c.dist });
      if (b) { W.counts.blocks++; cur.lean = Math.max(cur.lean, c.dist * 0.25); b.c = matK ? b.c : b.c; }
      if (c.dist > 0.05) cur.skew = Math.max(cur.skew, c.dist);
      for (const q of CN) if (q.on && q !== cur) q.lean = Math.max(q.lean, c.dist * 0.15);
    },
    bass(W, v, c) {
      const dir = c.color > 0.5 ? -1 : 1;
      spinV += dir * (0.8 + 2 * v); spinK = ANC(c.contour, [2.4, 1.6, 1, 0.6, 0.3]) * ANC(c.decay, [3, 1.8, 1, 0.55, 0.3]);
      bendT = dir * c.shape * 0.8; camAmpT = c.sweep; wob = Math.max(wob, c.dist); bK = ANC(c.decay, [1.2, 0.5, 0.15, 0.05, 0.01]);
    },
    chord(W, v, c) {
      const t = W.t, f = st5(c.color), cfg = st5(c.shape);
      holdT = t; holdLife = ANC(c.decay, [0.8, 2, 6, 16, 1e9]); moveDur = ANC(c.decay, [0.2, 0.4, 0.6, 1, 1.6]);   // DECAY: a troca é um estalo → lenta
      const list = CN.filter((q) => q.on).sort((a, b) => a.z - b.z).slice(0, 4);
      list.forEach((q, qi) => {
        q.tpl = f ? f - 1 : (q.tpl + 1) % TPL.length;
        for (let i = 0; i < q.n; i++) { const b = q.B[i]; if (!b.on || b.fall) continue; slotOf(q, i, SL); b.sx = b.x; b.sy = b.y; b.sz = b.z; b.tx = SL[0]; b.ty = SL[1]; b.tz = SL[2]; b.mv = t + i * 0.03; }
        q.scT = cfg === 1 ? 1.5 : cfg === 2 ? 0.6 : cfg === 4 ? (qi % 2 ? 1.45 : 0.7) : 1; q.yscT = cfg === 3 ? 1.7 : 1;
        q.art = Math.max(q.art, c.contour); if (c.dist > 0.05) q.skew = Math.max(q.skew, c.dist);
        if (c.sweep > 0.8) q.invT = 1 - q.invT;
      });
      spinV += (c.sweep > 0.05 ? c.sweep * 2.5 : 0); artK = ANC(c.decay, [3, 1.8, 1.1, 0.5, 0.2]);
      W.counts.rebuilds = (W.counts.rebuilds || 0) + 1;
    },
    snare(W, v, c) {
      const t = W.t, n = 1 + Math.round(c.shape * 4), dir = st5(c.sweep), force = 0.7 + c.contour * 1.6, back = ANC(c.decay, [0.5, 1, 2, 4, 8]);
      const list = CN.filter((q) => q.on && q.z < bench + SP * 2.5);
      for (const q of list) {
        for (let i = q.n - 1, k = 0; i >= 0 && k < n; i--) {
          const b = q.B[i]; if (!b.on || b.fall) continue;
          b.fall = true; b.backT = t + back; b.fx = b.x; b.fy = b.y; b.fz = b.z; k++; W.counts.tumbles++;
          const sp = (2 + R() * 3) * force; b.vx = (R() - 0.5) * sp; b.vy = sp * 0.8; b.vz = (R() - 0.5) * sp;
          if (dir === 1) b.vx = (R() < 0.5 ? -1 : 1) * sp * 1.4; else if (dir === 2) b.vz = -sp * 1.5; else if (dir === 3) b.vy = 0; else if (dir === 4) { const a = R() * TAU; b.vx = Math.cos(a) * sp; b.vz = Math.sin(a) * sp; }
        }
        if (c.dist > 0.05) q.skew = Math.max(q.skew, c.dist);
      }
    },
    hatFrom(W, i) { const q = cur && cur.n ? cur : CN.find((x) => x.on && x.n); if (!q) return { x: 0, y: 1, z: bench }; const b = q.B[(R() * q.n) | 0]; return { x: q.x + b.x, y: b.y + b.hh, z: q.z + b.z, c: b.c }; },
    percAt: () => ({ x: (R() - 0.5) * 8, y: 0, z: bench - 2 + R() * 10, dir: R() < 0.5 ? -1 : 1, vz: (R() - 0.5) * 0.4 }),
    axis: () => ({ x: 0, y: 1.2 }),
    update(W, dt, t) {
      spinV *= Math.exp(-dt * spinK); spinA += (0.12 + spinV) * dt * W.speed;
      bend += (bendT - bend) * ex(1.2, dt); bendT *= Math.exp(-dt * bK); camAmp += (camAmpT - camAmp) * ex(0.8, dt); camAmpT *= Math.exp(-dt * bK); wob *= Math.exp(-dt * 0.5);
      if (holdLife < 1e8 && t - holdT > holdLife) { holdLife = 1e9; for (const q of CN) if (q.on) { q.scT = 1; q.yscT = 1; } }
      for (const q of CN) {
        if (!q.on) continue;
        q.z += (q.zT - q.z) * ex(2.2, dt);
        if (q.z > bench + SP * 13) { q.on = false; continue; }
        q.sc += (q.scT - q.sc) * ex(2, dt); q.ysc += (q.yscT - q.ysc) * ex(2, dt); q.inv += (q.invT - q.inv) * ex(1.5, dt);
        q.art *= Math.exp(-dt * artK); q.skew *= Math.exp(-dt * 0.15); q.lean *= Math.exp(-dt * 0.1);
        q.x = bend * Math.pow((q.z - bench) / SP, 2) * 0.9;
        for (let i = 0; i < q.n; i++) {
          const b = q.B[i]; if (!b.on) continue;
          if (b.fall) {
            if (t < b.backT) { b.vy -= 12 * dt; b.fx += b.vx * dt; b.fy += b.vy * dt; b.fz += b.vz * dt; if (b.fy < b.hh) { b.fy = b.hh; b.vy *= -0.3; b.vx *= 0.7; b.vz *= 0.7; } b.rot += b.vx * dt * 0.5; }
            else { const k = ex(5, dt); b.fx += (b.tx - b.fx) * k; b.fy += (b.ty - b.fy) * k; b.fz += (b.tz - b.fz) * k; b.rot *= 1 - k; if (Math.abs(b.fx - b.tx) + Math.abs(b.fy - b.ty) + Math.abs(b.fz - b.tz) < 0.02) b.fall = false; }
            b.x = b.fx; b.y = b.fy; b.z = b.fz; continue;
          }
          if (b.mv > 0) { const s = clamp((t - b.mv) / moveDur, 0, 1), e = easeOut(s); b.x = b.sx + (b.tx - b.sx) * e; b.y = b.sy + (b.ty - b.sy) * e; b.z = b.sz + (b.tz - b.sz) * e; if (s >= 1) b.mv = -9; }
          else { b.x = b.tx; b.y = b.ty; b.z = b.tz; }
        }
      }
    },
    camera(W, C) {
      const T = W.T, vis = W.vis, a = -0.5 + Math.sin(T * 0.22) * camAmp * 1.1 + Math.sin(T * 0.05) * 0.2, rad = 5.6 - vis.scale * 1.2, pz = bench + 0.3;
      lookAt(C, Math.sin(a) * rad, 2.5 + camAmp * 2 * Math.sin(T * 0.17 + 1), pz - Math.cos(a) * rad, 0, 1.15, pz + 1.2);
      C.f = Math.min(W.S.W, W.S.H) * 0.95; C.bend = 0;
    },
    background(W) {
      const ctx = W.S.ctx, bi = NAMES.indexOf(W.bg), fi = W.col(NAMES.indexOf(W.fg));
      ctx.fillStyle = HEX[W.bg]; ctx.fillRect(0, 0, W.S.W, W.S.H);
      W.floor(0, TONE[bi][W.bg === 'black' ? 0 : 1], 0, bench);
      // a esteira da fila (uma faixa sólida que vai até o horizonte)
      const steps = 16; let px = 0, pz = bench + 2.5;
      for (let i = 1; i <= steps; i++) { const z = bench + 2.5 + (i / steps) * SP * 13, x = bend * Math.pow((z - bench) / SP, 2) * 0.9; W.quad(px - 1.7, 0.004, pz, px + 1.7, 0.004, pz, x + 1.7, 0.004, z, x - 1.7, 0.004, z, HEX[NAMES[fi]]); px = x; pz = z; }
    },
    items(W) { for (const q of CN) if (q.on) for (let i = 0; i < q.n; i++) { const b = q.B[i]; if (b.on) W.push(W.depth(q.x + b.x * q.sc, b.y, q.z + b.z * q.sc), 1, q, i); } },
    draw(W, it) {
      const q = it.o, b = q.B[it.a], t = W.t, vis = W.vis;
      let k = 1, dy = 0, dx = 0, dz = 0;
      if (b.t0 > 0 && !b.fall) {
        const s = clamp((t - b.t0) / 0.5, 0, 1);
        if (s < 1) {
          const e = easeOut(s), u = 1 - e;
          if (b.from === 1) dx = u * 8; else if (b.from === 2) { const a = u * 6; dx = Math.cos(a) * u * 4; dz = Math.sin(a) * u * 4; dy = u * 3; } else if (b.from === 3) { dx = -u * 6; dy = Math.sin(s * Math.PI) * 3 + u * 1; dz = -u * 4; } else if (b.from === 4) k = e; else dy = u * 6;
        } else if (b.el > 0.05) { const a = t - b.t0 - 0.5; dy = 0.35 * b.el * Math.exp(-a * 5) * Math.abs(Math.sin(a * 15)); }
      }
      const sc = q.sc * k, ys = q.ysc;
      let lx = b.x + b.ox, ly = b.y * ys, lz = b.z + b.oz;
      // vista explodida (CONTOUR do acorde / LFO articulação): os blocos se afastam do centro
      const art = q.art + Math.abs(vis.artic) * 0.8; if (art > 0.01) { lx *= 1 + art * 0.8; ly = ly * (1 + art * 0.5); lz += (it.a % 2 ? 1 : -1) * art * 0.6; }
      if (q.inv > 0.001) ly = ly + (4.2 - 2 * ly) * q.inv;
      lx += (q.skew + q.lean + vis.geom * 0.3) * ly * 0.3;
      const yaw = (q.cur ? spinA : q.yaw) + (wob > 0.01 ? wob * 0.05 * Math.sin(t * 19 + it.a) : 0), cs = Math.cos(yaw), sn = Math.sin(yaw);
      const wx = q.x + (lx * cs + lz * sn) * sc + dx, wz = q.z + (-lx * sn + lz * cs) * sc + dz, wy = ly * sc + dy, ci = W.col(b.c), mg = 1 + Math.abs(vis.magnet) * 0.2;
      const J = 0.93, hw = b.hw * sc * mg * J, hh = b.hh * sc * ys * J, hd = b.hd * sc * mg * J, rot = -yaw + b.rot;   // J: os encaixes ficam visíveis (Buscher)
      if (hw < 0.01) return;
      if (b.type === 1) W.cyl(wx, wy, wz, Math.max(hw, hd), hh, ci);
      else if (b.type === 2) W.prism(wx, wy, wz, hw, hh, hd, rot, ci);   // vela, telhado, rampa: prisma triangular
      else if (b.type === 3) { W.box(wx - Math.cos(rot) * hw * 0.75, wy - hh * 0.2, wz + Math.sin(rot) * hw * 0.75, hw * 0.25, hh * 0.8, hd, rot, 0, 0, ci); W.box(wx + Math.cos(rot) * hw * 0.75, wy - hh * 0.2, wz - Math.sin(rot) * hw * 0.75, hw * 0.25, hh * 0.8, hd, rot, 0, 0, ci); W.box(wx, wy + hh * 0.75, wz, hw, hh * 0.25, hd, rot, 0, 0, ci); }
      else if (b.type === 4) W.sphere(wx, wy, wz, Math.max(hw, hh), ci);
      else W.box(wx, wy, wz, hw, hh, hd, rot, 0, 0, ci);
    },
    state() { const on = CN.filter((q) => q.on); return { onTable: on.length, current: cur ? { tpl: cur.tpl, n: cur.n, of: cur.nB } : null, typeSub, fromM, matK, bend: +bend.toFixed(2), spin: +spinV.toFixed(2), inverted: on.filter((q) => q.inv > 0.5).length, falling: on.reduce((n, q) => n + q.B.filter((b) => b.on && b.fall).length, 0) }; },
    count: () => CN.reduce((n, q) => n + (q.on ? q.n : 0), 0),
  };
  return bauhausScene(canvas, spec);
}

// =====================================================================================
// 14 — CÍRCULO CROMÁTICO (Johannes Itten, a estrela de cores, 1921): anéis de segmentos de cor
// em 3D que se abrem até o horizonte; os sete contrastes de Itten reorganizam as cores.
// KICK uma onda de impacto sobe os segmentos e eles voltam. COLOR as cores que a onda deixa ·
//      SHAPE forma dos segmentos (cunha, pilar, cristal, esfera, disco) · SWEEP a onda (pra fora,
//      pra dentro, espiral, ponteiro, salpicada) · CONTOUR mola · DISTORTION alturas
//      irregulares · DECAY quanto a onda dura
// BASS os anéis giram como engrenagens (um pra cada lado). COLOR sentido · SHAPE o disco inclina
//      · SWEEP trajetória da câmera · CONTOUR rígido → fluido · DISTORTION tremor · DECAY quanto dura
// CHORD os contrastes: COLOR (de matiz, claro-escuro, quente-frio, complementar, de extensão) ·
//      SHAPE proporções dos anéis · SWEEP torção em espiral; no fim, as alturas se invertem ·
//      CONTOUR os anéis se afastam · DECAY quanto dura
// SNARE segmentos voam pra fora e voltam
// =====================================================================================
export function createColorCircle(canvas) {
  const NR = 11, NS = 12, NF = 14, RW = 1.25, R0 = 1.4;
  const SG = Array.from({ length: NR * NS }, () => ({ c: 0, nc: 0, wT: -9, form: 0, nform: 0, fT: -9, jag: 0, gone: false, goneT: -9, pc: 0, revT: 1e9, s1: 0 }));
  const FAR = Array.from({ length: NF * NS }, () => ({ c: 0 }));
  const WV = Array.from({ length: 6 }, () => ({ on: false, t0: 0, type: 0, A: 1, el: 0, k: 1, mat: null, form: 0, ang: 0 }));
  let spinV = 0, spinK = 1, ringA = new Float32Array(NR + NF), tilt = 0, tiltT = 0, tK = 0.15, camAmp = 0, camAmpT = 0, wob = 0, twist = 0, twistT = 0, inv = 0, invT = 0, gap = 0, gapK = 1.1, hMul = 1, hMulT = 1, wMul = 1, wMulT = 1, holdT = -9, holdLife = 1e9, contrast = 0, orbit = 0;
  // os contrastes de Itten com o círculo de 12 tons (cores além das primárias, chapadas)
  function contrastColor(k, ring, s) {
    if (k === 1) return ring % 3 === 2 ? 10 : (s + ring) % 2 ? 4 : 3;                                   // claro-escuro (e o cinza)
    if (k === 2) return s < NS / 2 ? [2, 12, 5, 13, 0][(s + ring) % 5] : [15, 1, 16, 6, 7][(s + ring) % 5]; // quente-frio
    if (k === 3) return WHEEL[(s + (ring % 2 ? 6 : 0)) % 12];                                             // complementares lado a lado
    if (k === 4) { const g = ring % 3; return g === 0 ? (s % 4 === 0 ? 2 : 7) : g === 1 ? (s % 3 === 0 ? 5 : 1) : (s % 2 ? 0 : 6); } // extensão (Goethe)
    return WHEEL[(s + ring) % 12];                                                                        // de matiz: o círculo inteiro
  }
  const ringR = (i) => R0 + i * RW * wMul + i * gap * 0.35;
  const spec = {
    env: [["cream", "black"], ["black", "cream"], ["blue", "cream"], ["yellow", "black"], ["red", "cream"], ["cream", "blue"], ["black", "yellow"]], envLight: [0, 3, 5], envDark: [1, 2, 6], maxFigs: 14,
    reset(W) {
      for (let i = 0; i < NR; i++) for (let s = 0; s < NS; s++) { const g = SG[i * NS + s]; g.c = contrastColor(0, i, s); g.form = 0; g.wT = -9; g.fT = -9; g.jag = 0; g.gone = false; g.revT = 1e9; g.s1 = R() * 2 - 1; }
      for (let i = 0; i < NF; i++) for (let s = 0; s < NS; s++) FAR[i * NS + s].c = contrastColor(0, NR + i, s);
      for (const w of WV) w.on = false;
      spinV = 0; spinK = 1; ringA.fill(0); tilt = tiltT = 0; tK = 0.15; camAmp = camAmpT = 0; wob = 0; twist = twistT = 0; inv = invT = 0; gap = 0; gapK = 1.1; hMul = hMulT = 1; wMul = wMulT = 1; holdT = -9; holdLife = 1e9; contrast = 0; orbit = 0;
      W.counts.waves = 0; W.counts.contrasts = 0; W.counts.flown = 0;
    },
    kick(W, v, c) {
      const w = WV.find((q) => !q.on) || WV.reduce((a, b) => (a.t0 < b.t0 ? a : b)), k = st5(c.color);
      w.on = true; w.t0 = W.t; w.type = st5(c.sweep); w.A = (0.8 + 1.2 * v) * (1 + (c.pitch || 0) * 0.3); w.el = c.contour; w.k = ANC(c.decay, [3, 1.6, 0.8, 0.4, 0.2]); w.mat = k ? MATS[k] : null; w.form = st5(c.shape); w.ang = R() * TAU;
      if (c.dist > 0.05) for (const g of SG) g.jag = Math.max(g.jag, c.dist * (R() * 1.6));
      W.counts.waves++;
    },
    bass(W, v, c) {
      const dir = c.color > 0.5 ? -1 : 1;
      spinV += dir * (0.5 + 1.2 * v); spinK = ANC(c.contour, [2.4, 1.6, 1, 0.6, 0.3]) * ANC(c.decay, [3, 1.8, 1, 0.55, 0.3]);
      tiltT = dir * c.shape * 0.45; camAmpT = c.sweep; wob = Math.max(wob, c.dist); tK = ANC(c.decay, [1.2, 0.5, 0.15, 0.05, 0.01]);
      orbit += dir * 0.15 * v;
    },
    chord(W, v, c) {
      const t = W.t, k = st5(c.color), cfg = st5(c.shape);
      contrast = k || (contrast + 1) % 5; W.counts.contrasts++;
      holdT = t; holdLife = ANC(c.decay, [0.8, 2, 6, 16, 1e9]);
      for (let i = 0; i < NR; i++) for (let s = 0; s < NS; s++) { const g = SG[i * NS + s]; g.pc = g.c; g.nc = contrastColor(contrast, i, s); g.wT = t + i * 0.06 + s * 0.008; g.revT = holdLife < 1e8 ? t + holdLife + i * 0.06 : 1e9; }
      for (let i = 0; i < NF; i++) for (let s = 0; s < NS; s++) FAR[i * NS + s].c = contrastColor(contrast, NR + i, s);
      hMulT = cfg === 1 ? 2.2 : cfg === 2 ? 0.4 : cfg === 4 ? 1.4 : 1; wMulT = cfg === 3 ? 1.5 : cfg === 4 ? 0.8 : 1;
      twistT = c.sweep * 0.5; if (c.sweep > 0.8) invT = 1 - invT;
      gap = Math.max(gap, c.contour * 2); gapK = ANC(c.decay, [3, 1.8, 1.1, 0.5, 0.2]);
      if (c.dist > 0.05) for (const g of SG) g.jag = Math.max(g.jag, c.dist);
    },
    snare(W, v, c) {
      const t = W.t, n = 2 + Math.round(c.shape * 10), dir = st5(c.sweep), force = 0.7 + c.contour * 1.6, back = ANC(c.decay, [0.5, 1, 2, 4, 8]);
      for (let q = 0; q < n; q++) {
        const i = (R() * NR) | 0, s = (R() * NS) | 0, g = SG[i * NS + s]; if (g.gone) continue;
        g.gone = true; g.goneT = t + back; W.counts.flown++;
        const a = (s + 0.5) / NS * TAU + ringA[i], r = ringR(i);
        W.shards(Math.cos(a) * r, 0.5, Math.sin(a) * r, g.c, 3 + Math.round(2 * v), dir, force, Math.cos(a), 1, 0.16);
      }
      if (c.dist > 0.05) for (const g of SG) g.jag = Math.max(g.jag, c.dist * R());
    },
    hatFrom(W, i) { const r = (R() * NR) | 0, s = (R() * NS) | 0, a = (s + 0.5) / NS * TAU + ringA[r], rr = ringR(r); return { x: Math.cos(a) * rr, y: 0.8, z: Math.sin(a) * rr, c: SG[r * NS + s].c }; },
    percAt() { const a = R() * TAU, r = ringR(NR) + 0.6; return { x: Math.cos(a) * r, y: 0, z: Math.sin(a) * r, dir: R() < 0.5 ? -1 : 1, vz: (R() - 0.5) * 0.6 }; },
    axis: () => ({ x: 0, y: 2 }),
    update(W, dt, t) {
      spinV *= Math.exp(-dt * spinK);
      for (let i = 0; i < NR + NF; i++) ringA[i] += (i % 2 ? -1 : 1) * (0.04 + spinV * (1 - i * 0.03)) * dt * W.speed + twist * dt * 0.2 * (i - NR / 2) * 0;
      tilt += (tiltT - tilt) * ex(1.2, dt); tiltT *= Math.exp(-dt * tK); camAmp += (camAmpT - camAmp) * ex(0.8, dt); camAmpT *= Math.exp(-dt * tK); wob *= Math.exp(-dt * 0.5);
      twist += (twistT - twist) * ex(1.2, dt); inv += (invT - inv) * ex(1.5, dt); gap *= Math.exp(-dt * gapK); hMul += (hMulT - hMul) * ex(2, dt); wMul += (wMulT - wMul) * ex(2, dt);
      if (holdLife < 1e8 && t - holdT > holdLife) { holdLife = 1e9; hMulT = 1; wMulT = 1; twistT = 0; }
      for (const w of WV) if (w.on && Math.exp(-(t - w.t0) * w.k) < 0.02 && t - w.t0 > 3) w.on = false;
      for (const g of SG) {
        if (g.wT > 0 && t >= g.wT) { g.c = g.nc; g.wT = -9; }
        if (g.revT < 1e8 && t >= g.revT) { g.c = g.pc; g.revT = 1e9; }
        if (g.fT > 0 && t >= g.fT) { g.form = g.nform; g.fT = -9; }
        if (g.gone && t > g.goneT) g.gone = false;
        g.jag *= Math.exp(-dt * 0.2);
      }
    },
    camera(W, C) {
      const T = W.T, vis = W.vis, a = T * 0.05 + orbit + Math.sin(T * 0.23) * camAmp * 0.9, rad = 17 - vis.scale * 3, h = 10 + camAmp * 3 * Math.sin(T * 0.19);
      lookAt(C, Math.sin(a) * rad, h, -Math.cos(a) * rad, 0, -1, 0);
      C.f = Math.min(W.S.W, W.S.H) * 0.82; C.bend = 0;
    },
    background(W) {
      const ctx = W.S.ctx;
      ctx.fillStyle = HEX[W.bg]; ctx.fillRect(0, 0, W.S.W, W.S.H);
      // os anéis de fora: planos, até o horizonte (o círculo de cores não acaba)
      const ti = tilt;
      for (let i = NF - 1; i >= 0; i--) {
        const r0 = ringR(NR + i) - RW * 0.5, r1 = r0 + RW * wMul * (1 + i * 0.25);
        for (let s = 0; s < NS; s++) {
          const a0 = s / NS * TAU + ringA[NR + i] + twist * (NR + i), a1 = (s + 1) / NS * TAU + ringA[NR + i] + twist * (NR + i), col = HEX[NAMES[W.col(FAR[i * NS + s].c)]];
          const p = (r, a) => [Math.cos(a) * r, Math.sin(a) * r * Math.sin(ti) * 0 - Math.cos(a) * r * 0 + Math.sin(a) * r * Math.sin(ti), Math.sin(a) * r * Math.cos(ti)];
          const A = p(r0, a0), B = p(r0, a1), Cc = p(r1, a1), Dd = p(r1, a0);
          W.quad(A[0], A[1] - 0.05, A[2], B[0], B[1] - 0.05, B[2], Cc[0], Cc[1] - 0.05, Cc[2], Dd[0], Dd[1] - 0.05, Dd[2], col);
        }
      }
    },
    items(W) {
      for (let i = 0; i < NR; i++) for (let s = 0; s < NS; s++) {
        if (SG[i * NS + s].gone) continue;
        const a = (s + 0.5) / NS * TAU + ringA[i] + twist * i, r = ringR(i), x = Math.cos(a) * r, z = Math.sin(a) * r;
        W.push(W.depth(x, z * Math.sin(tilt), z * Math.cos(tilt)), 1, SG[i * NS + s], i * NS + s);
      }
    },
    draw(W, it) {
      const g = it.o, idx = it.a, i = (idx / NS) | 0, s = idx % NS, t = W.t, vis = W.vis;
      const a = (s + 0.5) / NS * TAU + ringA[i] + twist * i, r = ringR(i);
      // altura: base + as ondas que passam por aqui
      let h = 0.25 + g.jag * 0.8 * (g.s1 + 1) * 0.5;
      for (const w of WV) {
        if (!w.on) continue;
        const e = t - w.t0, dec = Math.exp(-e * w.k);
        let d;
        if (w.type === 1) d = r - (ringR(NR) - e * 9); else if (w.type === 2) d = r - (e * 9 - ((a - w.ang) % TAU + TAU) % TAU / TAU * 6); else if (w.type === 3) { const da = ((a - w.ang - e * 3) % TAU + TAU) % TAU; d = Math.min(da, TAU - da) * 3; } else if (w.type === 4) d = (Math.sin(idx * 12.9898 + w.t0 * 7) * 43758.5453 % 1) * 6 - e * 4; else d = r - e * 9;
        const bump = Math.exp(-d * d * 0.6) * (1 + w.el * Math.cos(d * 2.5)) * w.A * dec;
        if (bump > 0.25) { if (w.mat && g.wT < 0 && g.c !== g.nc + 99) { g.c = pickC(R, w.mat); } if (w.form !== g.form && g.fT < 0) { g.nform = w.form; g.fT = t; } }
        h += Math.max(0, bump) * 1.6;
      }
      h = h * hMul * (1 + Math.abs(vis.magnet) * 0.4 * Math.sin(t * 3 + i)) * (1 - 2 * inv);
      const wb = wob > 0.01 ? wob * 0.15 * Math.sin(t * 17 + idx) : 0, ci = W.col(g.c), hw = Math.max(0.05, r * Math.sin(Math.PI / NS) * 0.92), hd = RW * wMul * 0.42;
      const rx = Math.cos(a) * (r + Math.abs(vis.artic) * i * 0.2), rz = Math.sin(a) * (r + Math.abs(vis.artic) * i * 0.2), yc = h / 2 + wb;
      const x = rx, y = yc + rz * Math.sin(tilt), z = rz * Math.cos(tilt), yaw = Math.PI / 2 - a + (g.jag + vis.geom * 0.3) * g.s1 * 0.3;
      const fm = g.form, ah = Math.abs(h);
      if (fm === 1) W.cyl(x, y, z, Math.min(hw, hd) * 0.8, Math.max(0.05, ah / 2), ci);
      else if (fm === 2) W.crystal(x, y, z, Math.max(0.15, ah * 0.45), a, ci);
      else if (fm === 3) W.sphere(x, y + 0.1, z, Math.min(hw, hd) * 0.85 * (0.6 + Math.min(1, ah) * 0.4), ci);
      else if (fm === 4) W.cyl(x, Math.max(0.05, y), z, Math.min(hw, hd) * 1.05, 0.05, ci);
      else W.box(x, y, z, hw, Math.max(0.04, ah / 2), hd, yaw, -tilt, 0, ci);
    },
    state() { return { contrast, waves: WV.filter((w) => w.on).length, forms: SG.reduce((a, g) => { a[g.form] = (a[g.form] || 0) + 1; return a; }, {}), flownNow: SG.filter((g) => g.gone).length, tilt: +tilt.toFixed(2), twist: +twist.toFixed(2), inv: +inv.toFixed(2), gap: +gap.toFixed(2), hMul: +hMul.toFixed(2), spin: +spinV.toFixed(2) }; },
    count: () => NR * NS,
  };
  return bauhausScene(canvas, spec);
}

// =====================================================================================
// 15 — JOGO DE LUZES (Ludwig Hirschfeld-Mack, Farbenlichtspiele, 1922): num teatro escuro,
// lâmpadas no chão lançam feixes sólidos de cor numa tela sem fim; formas de luz (círculos,
// quadrados, triângulos, barras) deslizam pela tela — um jogo de cores feito pra tocar com música.
// A câmera anda de lado: a tela e as fileiras de lâmpadas não acabam.
// KICK acende uma forma nova (com o feixe dela) e todas saltam. COLOR cores · SHAPE forma
//      (círculo, quadrado, triângulo, barra, meia-lua) · SWEEP movimento (desliza, sobe e desce,
//      diagonal, gira, pulsa) · CONTOUR elástico · DISTORTION deforma · DECAY quanto a luz dura
// BASS as lâmpadas varrem: as formas giram em volta do centro. COLOR sentido · SHAPE a tela se
//      curva · SWEEP trajetória da câmera · CONTOUR rígido → fluido · DISTORTION tremor · DECAY
// CHORD a composição: COLOR (ecos de luz, grade, anel, diagonal, pilha) · SHAPE proporções ·
//      SWEEP giro e espelho · CONTOUR as formas saem da tela e flutuam · DECAY quanto dura
// SNARE as formas se estilhaçam
// =====================================================================================
export function createLightPlay(canvas) {
  const MAXS = 34, ZS = 26, SH = 16, LAMPX = 4, LAMPZ = [12, 16, 20], LY = 1.1;
  const SHP = Array.from({ length: MAXS }, () => ({ on: false, bT: -9, kind: 0, x: 0, y: 0, hx: 0, hy: 0, s: 1, sT: 1, asp: 1, c: 0, mv: 0, ph: 0, sp: 1, t0: -9, el: 0, life: 1e9, born: 0, dieT: -9, rot: 0, rv: 0, skew: 0, lx: 0, lz: 0, tx: 0, ty: 0, fw: 0, fwT: 0, dz: 0, dzT: 0, jT: -9, jA: 0, s1: 0 }));
  let camX = 0, boost = 0, orb = 0, orbV = 0, orbK = 1, curve = 0, curveT = 0, cK = 0.15, camAmp = 0, camAmpT = 0, wob = 0, holdT = -9, holdLife = 1e9, mirror = 0, mirrorT = 0, sMul = 1, sMulT = 1;
  const PX = new Float32Array(8), PY = new Float32Array(8), PZ = new Float32Array(8), P = [0, 0, 0];
  const LMP = Array.from({ length: 90 }, () => ({ x: 0, z: 0 }));
  const lampFor = (x, out) => { out[0] = Math.round(x / LAMPX) * LAMPX; out[1] = LAMPZ[(R() * LAMPZ.length) | 0]; return out; };
  const LP = [0, 0];
  function add(W, kind, x, y, c, size, el, life, mv) {
    const e = SHP.find((q) => !q.on) || SHP.reduce((a, b) => (a.born < b.born ? a : b));
    e.on = true; e.kind = kind; e.x = e.hx = x; e.y = e.hy = y; e.s = 0; e.sT = size; e.asp = 1; e.c = c; e.mv = mv; e.ph = R() * TAU; e.sp = 0.4 + R() * 0.6; e.t0 = W.t; e.el = el; e.life = life; e.born = W.t; e.dieT = -9;
    e.rot = R() * TAU; e.rv = 0; e.skew = 0; e.bT = W.t; lampFor(x, LP); e.lx = LP[0]; e.lz = LP[1]; e.fw = 0; e.fwT = 0; e.dz = 0; e.dzT = 0; e.jT = -9; e.jA = 0; e.s1 = R() * 2 - 1;
    return e;
  }
  const visible = () => SHP.filter((e) => e.on && e.dieT < 0 && Math.abs(e.x - camX) < 26);
  const screenZ = (x) => ZS + curve * Math.pow((x - camX) / 10, 2) * 4;
  const spec = {
    env: [["black", "cream"], ["blue", "cream"], ["black", "yellow"], ["blue", "yellow"], ["red", "cream"], ["black", "red"], ["blue", "red"]], envLight: [0, 4, 5], envDark: [1, 2, 3, 6], maxFigs: 14, figSize: 0.5,
    reset(W) {
      for (const e of SHP) e.on = false;
      camX = 0; boost = 0; orb = 0; orbV = 0; orbK = 1; curve = curveT = 0; cK = 0.15; camAmp = camAmpT = 0; wob = 0; holdT = -9; holdLife = 1e9; mirror = mirrorT = 0; sMul = sMulT = 1;
      W.counts.lights = 0; W.counts.shattered = 0; W.counts.echoesOfLight = 0;
      for (let i = 0; i < 9; i++) { const e = add(W, (R() * 5) | 0, (R() - 0.5) * 30, 3 + R() * 10, [0, 1, 2, 4][(R() * 4) | 0], 1.4 + R() * 2, 0, 1e9, 0); e.t0 = -9; }
    },
    kick(W, v, c) {
      const t = W.t, k = st5(c.color), sh = st5(c.shape), mv = st5(c.sweep);
      const e = add(W, sh, camX + (R() - 0.5) * 22 + (c.pan || 0) * 6, 3 + R() * 10, k ? pickC(R, MATS[k]) : [0, 1, 2, 4, 0][(R() * 5) | 0], (1.3 + R() * 2.2) * (1 + (c.pitch || 0) * 0.3), c.contour, ANC(c.decay, [1.2, 3, 10, 30, 1e9]), mv);
      e.skew = c.dist; W.counts.lights++;
      const vs = visible(); for (let i = 0; i < 2 && vs.length; i++) vs[(R() * vs.length) | 0].bT = t;   // mais duas lâmpadas piscam
      for (const q of vs) { q.jT = t; q.jA = (0.6 + 0.8 * v) * (1 + c.contour * 1.5); q.el = Math.max(q.el, c.contour); if (c.sweep > 0.05) q.mv = mv; if (c.dist > 0.05) q.skew = Math.max(q.skew, c.dist * (0.4 + R() * 0.6)); if (c.decay < 0.2 && q.life > 1e8 && R() < 0.3) q.life = t - q.born + 0.8 + R(); }
      boost = Math.min(1.5, boost + 0.12 * v);
    },
    bass(W, v, c) {
      const dir = c.color > 0.5 ? -1 : 1;
      orbV += dir * (0.5 + 1.2 * v); orbK = ANC(c.contour, [2.4, 1.6, 1, 0.6, 0.3]) * ANC(c.decay, [3, 1.8, 1, 0.55, 0.3]);
      curveT = dir * c.shape; camAmpT = c.sweep; wob = Math.max(wob, c.dist); cK = ANC(c.decay, [1.2, 0.5, 0.15, 0.05, 0.01]);
      boost = Math.min(2, boost + 0.2 + 0.3 * v);
    },
    chord(W, v, c) {
      const t = W.t, f = st5(c.color), cfg = st5(c.shape), list = visible();
      holdT = t; holdLife = ANC(c.decay, [0.8, 2, 6, 16, 1e9]);
      if (!f) { for (const q of list.slice(0, 5)) for (const s of [-1, 1]) { const e = add(W, q.kind, q.x + s * q.sT * 1.6, q.y + s * 0.8, q.c, q.sT * 0.55, c.contour, holdLife, q.mv); e.lx = q.lx; e.lz = q.lz; W.counts.echoesOfLight++; } }
      else list.forEach((q, i, a) => {
        const n = a.length;
        if (f === 1) { q.tx = camX + ((i % 5) - 2) * 5.5; q.ty = 3 + Math.floor(i / 5) * 4; }
        else if (f === 2) { const an = (i / n) * TAU; q.tx = camX + Math.cos(an) * 9; q.ty = 8 + Math.sin(an) * 5; }
        else if (f === 3) { const u = n > 1 ? i / (n - 1) * 2 - 1 : 0; q.tx = camX + u * 16; q.ty = 8 + u * 5; }
        else { q.tx = camX; q.ty = 1.5 + i * (13 / Math.max(1, n)); }
        q.fwT = 1;
      });
      sMulT = cfg === 1 ? 1.6 : cfg === 2 ? 0.55 : 1;
      if (cfg) list.forEach((q, i) => { q.asp = cfg === 3 ? 2.2 : cfg === 4 ? (i % 2 ? 1.9 : 0.55) : 1; });
      for (const q of list) { q.rv = (q.s1 > 0 ? 1 : -1) * c.sweep * 2.2; q.dzT = -(0.5 + q.s1 * 0.5 + 0.5) * c.contour * 8; if (c.dist > 0.05) q.skew = Math.max(q.skew, c.dist); }
      if (c.sweep > 0.8) mirrorT = 1 - mirrorT;
    },
    snare(W, v, c) {
      const t = W.t, list = visible(), n = Math.min(list.length, 1 + Math.round(c.shape * 4)), dir = st5(c.sweep), force = 0.7 + c.contour * 1.6;
      for (let i = 0; i < n; i++) { const e = list.splice((R() * list.length) | 0, 1)[0]; e.dieT = t; W.counts.shattered++; W.shards(e.x, e.y, screenZ(e.x) - 0.3, e.c, 6 + Math.round(4 * v), dir === 2 ? 2 : dir, force, Math.sign(e.x - camX || 1), 1, 0.2); }
      if (c.dist > 0.05) for (const q of visible()) q.skew = Math.max(q.skew, c.dist * (0.6 + R() * 0.6));
    },
    hatFrom(W, i) { const lx = Math.round((camX + (R() - 0.5) * 20) / LAMPX) * LAMPX, lz = LAMPZ[(R() * LAMPZ.length) | 0]; const l = visible(); return { x: lx, y: LY, z: lz, c: l.length ? l[(R() * l.length) | 0].c : 2 }; },
    percAt: () => ({ x: camX + (R() - 0.5) * 16, y: 0, z: ZS - 3 - R() * 3, dir: R() < 0.5 ? -1 : 1, vz: 0 }),
    axis: () => ({ x: camX, y: 6 }),
    update(W, dt, t) {
      boost *= Math.exp(-dt * 1.3); camX += dt * 1.2 * W.speed * (1 + boost);
      orbV *= Math.exp(-dt * orbK); orb += orbV * dt; curve += (curveT - curve) * ex(1.2, dt); curveT *= Math.exp(-dt * cK);
      camAmp += (camAmpT - camAmp) * ex(0.8, dt); camAmpT *= Math.exp(-dt * cK); wob *= Math.exp(-dt * 0.5); mirror += (mirrorT - mirror) * ex(2, dt); sMul += (sMulT - sMul) * ex(2, dt);
      if (holdLife < 1e8 && t - holdT > holdLife) { holdLife = 1e9; sMulT = 1; for (const e of SHP) if (e.on) { e.fwT = 0; e.dzT = 0; e.asp = 1; } }
      for (const e of SHP) {
        if (!e.on) continue;
        if (e.x < camX - 40) { e.on = false; continue; }
        if (e.dieT < 0 && t - e.born > e.life) e.dieT = t;
        if (e.dieT > 0 && t - e.dieT > 0.5) { e.on = false; continue; }
        e.ph += dt * e.sp * W.speed; e.rot += e.rv * dt; e.rv *= Math.exp(-dt * 0.3); e.skew *= Math.exp(-dt * 0.12);
        e.fw += (e.fwT - e.fw) * ex(2.5, dt); e.dz += (e.dzT - e.dz) * ex(2, dt);
        let x = e.hx, y = e.hy;
        if (e.mv === 0) x += Math.sin(e.ph) * 4; else if (e.mv === 1) y += Math.sin(e.ph) * 3; else if (e.mv === 2) { x += Math.sin(e.ph) * 3; y += Math.sin(e.ph) * 2.2; } else if (e.mv === 3) { x += Math.cos(e.ph) * 3; y += Math.sin(e.ph) * 3; }
        // as lâmpadas varrem (BASS): giro em volta do centro da tela
        if (Math.abs(orb) > 0.001) { const cx = camX, cy = 8, dx = x - cx, dy = y - cy, ca = Math.cos(orb), sa = Math.sin(orb); x = cx + dx * ca - dy * sa; y = cy + dx * sa + dy * ca; }
        e.x = x + (e.tx - x) * e.fw; e.y = clamp(y + (e.ty - y) * e.fw, 0.5, SH);
      }
    },
    camera(W, C) {
      const T = W.T, vis = W.vis, a = Math.sin(T * 0.2) * camAmp * 0.6;
      lookAt(C, camX + Math.sin(a) * 12, 3.2 + camAmp * 3 * Math.sin(T * 0.17), 4 - (1 - Math.cos(a)) * 5 + vis.scale * 3, camX, 7.5, ZS);
      C.f = Math.min(W.S.W, W.S.H) * 0.7; C.bend = 0;
    },
    background(W) {
      const ctx = W.S.ctx, bi = NAMES.indexOf(W.bg), fi = W.col(NAMES.indexOf(W.fg));
      ctx.fillStyle = HEX[W.bg]; ctx.fillRect(0, 0, W.S.W, W.S.H);
      W.floor(0, TONE[bi][W.bg === 'black' ? 0 : 1], camX, 10);
      // a tela sem fim: painéis lado a lado (dois tons da mesma cor)
      for (let k = Math.floor((camX - 40) / 8); k * 8 < camX + 40; k++) {
        const x0 = k * 8, x1 = x0 + 8, z0 = screenZ(x0), z1 = screenZ(x1), col = TONE[fi][k % 2 ? 0 : 1];
        W.quad(x0, 0, z0, x1, 0, z1, x1, SH, z1, x0, SH, z0, col);
      }
    },
    items(W) {
      // as lâmpadas no chão (fileiras sem fim)
      let n = 0;
      for (const lz of LAMPZ) for (let lx = Math.floor((camX - 30) / LAMPX) * LAMPX; lx < camX + 30 && n < LMP.length; lx += LAMPX) { const l = LMP[n++]; l.x = lx; l.z = lz; W.push(W.depth(lx, 0.4, lz), 3, l); }
      for (const e of SHP) if (e.on) { W.push(W.depth(e.x, e.y, screenZ(e.x) + e.dz - 0.05), 1, e); W.push(W.depth((e.x + e.lx) / 2, e.y / 2, (screenZ(e.x) + e.lz) / 2), 2, e); }
    },
    draw(W, it) {
      const t = W.t, vis = W.vis;
      if (it.k === 3) {   // a lâmpada (Wagenfeld: esfera, haste e base — sem brilho, só formas sólidas)
        const lx = it.o.x, lz = it.o.z;
        W.cyl(lx, 0.035, lz, 0.34, 0.035, W.col(3)); W.box(lx, 0.55, lz, 0.035, 0.5, 0.035, 0, 0, 0, W.col(3)); W.sphere(lx, LY, lz, 0.27, W.col(4));
        return;
      }
      const e = it.o;
      let k = e.t0 > 0 ? elastic(clamp((t - e.t0) / 0.45, 0, 1), e.el) : 1;
      if (e.dieT > 0) k *= Math.max(0, 1 - (t - e.dieT) / 0.5);
      if (e.mv === 4) k *= 1 + 0.35 * Math.sin(e.ph * 2);
      if (k < 0.03) return;
      let jy = 0; if (e.jA) { const a = t - e.jT; if (a < 1.4) jy = e.jA * Math.exp(-a * 4) * Math.abs(Math.cos(a * 10 * Math.max(0.2, e.el))) ; else e.jA = 0; }
      const s = e.sT * k * sMul * (1 + vis.scale * 0.3) * (1 + Math.abs(vis.magnet) * 0.3 * Math.sin(t * 4 + e.s1 * 3));
      let x = e.x; if (mirror > 0.01) x = camX + (x - camX) * (1 - 2 * mirror);
      const y = e.y + jy + (wob > 0.01 ? wob * 0.3 * Math.sin(t * 15 + e.s1 * 7) : 0), z = screenZ(x) - 0.05 + e.dz - Math.abs(vis.artic) * 3 * (e.s1 + 1), sk = e.skew + vis.geom * 0.4;
      const ci = W.col(e.c), col = HEX[NAMES[ci]];
      if (it.k === 2) {   // o feixe: triângulo sólido da lâmpada até a forma — acende no golpe e se apaga
        if (e.dieT > 0) return;
        const fl = t - e.bT, on = fl < 0.9 ? 1 - fl / 0.9 : 0.1;
        const bw = s * 0.55 * on; PX[0] = e.lx; PY[0] = LY; PZ[0] = e.lz; PX[1] = x - bw; PY[1] = y; PZ[1] = z + 0.02; PX[2] = x + bw; PY[2] = y; PZ[2] = z + 0.02;
        W.poly(PX, PY, PZ, 3, TONE[ci][ci === 3 ? 0 : 2]);
        return;
      }
      const rot = e.rot;
      if (e.kind === 0) { if (!W.proj(x, y, z, P)) return; W.S.ctx.fillStyle = col; W.S.ctx.beginPath(); W.S.ctx.ellipse(P[0], P[1], s * P[2] * (1 + sk * 0.5) * e.asp, s * P[2] / (1 + sk * 0.5), rot * 0.2, 0, TAU); W.S.ctx.fill(); return; }
      let n;
      if (e.kind === 1) { n = 4; for (let i = 0; i < 4; i++) { const a = rot + Math.PI / 4 + i * Math.PI / 2; PX[i] = Math.cos(a) * s * 1.1 * e.asp; PY[i] = Math.sin(a) * s * 1.1; } }
      else if (e.kind === 2) { n = 3; for (let i = 0; i < 3; i++) { const a = rot + i * TAU / 3 - Math.PI / 2; PX[i] = Math.cos(a) * s * 1.2 * e.asp; PY[i] = Math.sin(a) * s * 1.2; } }
      else if (e.kind === 3) { n = 4; const L = s * 2.4 * e.asp, w = s * 0.28, cr = Math.cos(rot), sr = Math.sin(rot); PX[0] = -cr * L - sr * w; PY[0] = -sr * L + cr * w; PX[1] = cr * L - sr * w; PY[1] = sr * L + cr * w; PX[2] = cr * L + sr * w; PY[2] = sr * L - cr * w; PX[3] = -cr * L + sr * w; PY[3] = -sr * L - cr * w; }
      else { n = 8; for (let i = 0; i < 8; i++) { const a = rot + (i / 7) * Math.PI; PX[i] = Math.cos(a) * s * e.asp; PY[i] = Math.sin(a) * s; } }
      for (let i = 0; i < n; i++) { PX[i] += x + sk * PY[i] * (e.s1 > 0 ? 0.8 : -0.8); PY[i] += y; PZ[i] = z; }
      W.poly(PX, PY, PZ, n, col);
    },
    state() { const on = SHP.filter((e) => e.on); return { lightsOn: on.length, kinds: on.reduce((a, e) => { a[e.kind] = (a[e.kind] || 0) + 1; return a; }, {}), orb: +orb.toFixed(2), curve: +curve.toFixed(2), mirror: +mirror.toFixed(2), sMul: +sMul.toFixed(2), floating: on.filter((e) => e.dz < -0.5).length, camX: +camX.toFixed(1) }; },
    count: () => SHP.reduce((n, e) => n + (e.on ? 1 : 0), 0),
  };
  return bauhausScene(canvas, spec);
}

// =====================================================================================
// 16 — CONSTELAÇÕES (Josef Albers, Structural Constellations, 1953–58): estruturas de linhas
// (cubos, prismas, Ls, escadas, fitas dobradas) que nunca se decidem — a mesma figura pode ser
// vista de dois jeitos. Um campo delas, sem fim; elas se desenham e se apagam.
// KICK uma estrutura nova se desenha (linha por linha) e as próximas pulsam. COLOR cor das linhas
//      · SHAPE a estrutura (cubo, prisma, L, escada, fita) · SWEEP onde (livre, centro, fileira,
//      espiral, bordas) e deslocamento · CONTOUR desenho elástico · DISTORTION a perspectiva
//      fica ambígua (vértices fora do lugar) · DECAY quanto tempo até se apagar
// BASS todas giram. COLOR sentido · SHAPE inclinação · SWEEP trajetória da câmera · CONTOUR
//      rígido → fluido · DISTORTION tremor · DECAY quanto dura
// CHORD constelação: COLOR (gêmeas invertidas, grade, anel, linha, espiral) · SHAPE escala ·
//      SWEEP giro em conjunto e, no fim, todas se invertem (a outra leitura) · CONTOUR as arestas
//      se separam (vista explodida) · DECAY quanto dura
// SNARE as linhas se partem em pedaços
// =====================================================================================
export function createConstellations(canvas) {
  const MAXS = 38, LZ = 7, FAR = 80;
  const box = (x0, y0, z0, x1, y1, z1) => { const v = [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]]; const e = [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]]; return { v, e }; };
  const merge = (...ps) => { const v = [], e = []; for (const p of ps) { const o = v.length; v.push(...p.v); e.push(...p.e.map(([a, b]) => [a + o, b + o])); } return { v, e }; };
  const TPL = [
    box(-1, -1, -1, 1, 1, 1),
    (() => { const v = [[-1, -1, -1], [1, -1, -1], [0, 1, -1], [-1, -1, 1], [1, -1, 1], [0, 1, 1]]; return { v, e: [[0, 1], [1, 2], [2, 0], [3, 4], [4, 5], [5, 3], [0, 3], [1, 4], [2, 5]] }; })(),
    merge(box(-1, -1, -0.6, 0.2, 1.2, 0.6), box(0.2, -1, -0.6, 1.4, 0, 0.6)),
    merge(box(-1.2, -1, -0.6, -0.2, 0, 0.6), box(-0.2, -1, -0.6, 0.8, 1, 0.6), box(0.8, -1, -0.6, 1.8, 0.2, 0.6)),
    (() => { const v = [], e = []; for (let i = 0; i < 5; i++) { const x = -1.6 + i * 0.8, y = i % 2 ? 0.7 : -0.7; v.push([x, y, -0.5], [x, y, 0.5]); const k = i * 2; e.push([k, k + 1]); if (i) e.push([k - 2, k], [k - 1, k + 1]); } return { v, e }; })(),
  ];
  const ST = Array.from({ length: MAXS }, () => ({ on: false, x: 0, y: 0, z: 0, hx: 0, hy: 0, type: 0, yaw: 0, pitch: 0, rv: 0, s: 1, sT: 1, c: 4, t0: -9, dd: 1, el: 0, life: 1e9, born: 0, dieT: -9, jit: 0, inv: 0, invT: 0, art: 0, tx: 0, ty: 0, fw: 0, fwT: 0, pT: -9, pA: 0, s1: 0, ox: 0, oxT: 0 }));
  const J = Array.from({ length: MAXS }, () => new Float32Array(48));
  let camZ = 0, boost = 0, layerNext = 1, spinV = 0, spinK = 1, pitchT = 0, pitch = 0, pK = 0.15, camAmp = 0, camAmpT = 0, wob = 0, spawnI = 0, holdT = -9, holdLife = 1e9, sMul = 1, sMulT = 1, sync = 0;
  const V0 = [0, 0, 0], V1 = [0, 0, 0], Q0 = [0, 0, 0], Q1 = [0, 0, 0];
  function add(W, type, x, y, z, c, size, t0, el, life) {
    const i = ST.findIndex((q) => !q.on); if (i < 0) return null;
    const s = ST[i];
    s.on = true; s.type = type; s.x = s.hx = x; s.y = s.hy = y; s.z = z; s.yaw = R() * TAU; s.pitch = (R() - 0.5) * 0.8; s.rv = 0; s.s = 1; s.sT = size; s.c = c; s.t0 = t0; s.dd = 0.6; s.el = el; s.life = life; s.born = t0; s.dieT = -9;
    s.jit = 0; s.inv = s.invT = 0; s.art = 0; s.fw = s.fwT = 0; s.pT = -9; s.pA = 0; s.s1 = R() * 2 - 1; s.ox = s.oxT = 0;
    const j = J[i]; for (let k = 0; k < 48; k++) j[k] = R() * 2 - 1;
    return s;
  }
  function genLayer(W, k) { const n = 2 + ((R() * 3) | 0); for (let i = 0; i < n; i++) add(W, (R() * 5) | 0, (R() - 0.5) * 16, (R() - 0.5) * 6 + 1, k * LZ + (R() - 0.5) * 2, -1, 0.8 + R() * 0.8, -9, 0, 1e9); }
  const visible = (a, b) => ST.filter((s) => s.on && s.dieT < 0 && s.z > camZ + a && s.z < camZ + b);
  function place(mode, i, out) {
    if (mode === 1) { out[0] = (R() - 0.5) * 1.5; out[1] = 1 + (R() - 0.5); }
    else if (mode === 2) { out[0] = ((i % 5) - 2) * 3.4; out[1] = 1; }
    else if (mode === 3) { const a = i * 2.4, r = 1 + 0.9 * Math.sqrt(i % 25); out[0] = Math.cos(a) * r; out[1] = 1 + Math.sin(a) * r * 0.5; }
    else if (mode === 4) { out[0] = (R() < 0.5 ? -1 : 1) * (6 + R() * 2); out[1] = R() < 0.5 ? -1.5 : 4; }
    else { out[0] = (R() - 0.5) * 14; out[1] = (R() - 0.5) * 5 + 1; }
    return out;
  }
  const PP = [0, 0];
  const spec = {
    env: [["black", "cream"], ["blue", "cream"], ["cream", "black"], ["black", "yellow"], ["red", "cream"], ["blue", "yellow"], ["yellow", "black"]], envLight: [2, 6], envDark: [0, 1, 3, 5], maxFigs: 14, figSize: 0.45,
    reset(W) {
      for (const s of ST) s.on = false;
      camZ = 0; boost = 0; layerNext = 1; spinV = 0; spinK = 1; pitchT = pitch = 0; pK = 0.15; camAmp = camAmpT = 0; wob = 0; spawnI = 0; holdT = -9; holdLife = 1e9; sMul = sMulT = 1; sync = 0;
      W.counts.drawn = 0; W.counts.snapped = 0; W.counts.twins = 0;
      while (layerNext * LZ < camZ + FAR) genLayer(W, layerNext++);
    },
    kick(W, v, c) {
      const t = W.t, k = st5(c.color), sh = st5(c.shape), mode = st5(c.sweep);
      place(mode, spawnI++, PP);
      const s = add(W, sh, PP[0] + (c.pan || 0) * 3, PP[1], camZ + 10 + R() * 8, k ? pickC(R, MATS[k]) : -1, (0.9 + R() * 0.7) * (1 + (c.pitch || 0) * 0.3), t, c.contour, ANC(c.decay, [1.2, 3, 10, 30, 1e9]));
      if (s) { s.jit = c.dist; s.dd = ANC(c.decay, [0.25, 0.4, 0.6, 0.9, 1.2]); W.counts.drawn++; }
      for (const q of visible(2, 30)) { q.pT = t; q.pA = (0.12 + 0.2 * v) * (1 + c.contour * 1.5); q.el = Math.max(q.el, c.contour); if (c.sweep > 0.05) q.oxT += (R() - 0.5) * 3 * c.sweep; if (c.dist > 0.05) q.jit = Math.max(q.jit, c.dist * (0.4 + R() * 0.6)); if (c.decay < 0.2 && q.life > 1e8 && R() < 0.3) q.life = t - q.born + 0.8 + R(); }
      boost = Math.min(1.5, boost + 0.12 * v);
    },
    bass(W, v, c) {
      const dir = c.color > 0.5 ? -1 : 1;
      spinV += dir * (0.8 + 2 * v); spinK = ANC(c.contour, [2.4, 1.6, 1, 0.6, 0.3]) * ANC(c.decay, [3, 1.8, 1, 0.55, 0.3]);
      pitchT = dir * c.shape * 0.8; camAmpT = c.sweep; wob = Math.max(wob, c.dist); pK = ANC(c.decay, [1.2, 0.5, 0.15, 0.05, 0.01]);
      boost = Math.min(2, boost + 0.2 + 0.3 * v);
    },
    chord(W, v, c) {
      const t = W.t, f = st5(c.color), cfg = st5(c.shape), list = visible(1, 40);
      holdT = t; holdLife = ANC(c.decay, [0.8, 2, 6, 16, 1e9]);
      if (!f) { for (const q of list.slice(0, 6)) { const s = add(W, q.type, q.x + 2.6 * (q.s1 > 0 ? 1 : -1), q.y, q.z + 0.5, q.c, q.sT, t, c.contour, holdLife); if (s) { s.yaw = q.yaw; s.pitch = q.pitch; s.invT = 1; W.counts.twins++; } } }
      else list.forEach((q, i, a) => {
        const n = a.length;
        if (f === 1) { q.tx = ((i % 4) - 1.5) * 4; q.ty = 1 + (Math.floor(i / 4) % 3 - 1) * 3; }
        else if (f === 2) { const an = (i / n) * TAU; q.tx = Math.cos(an) * 6; q.ty = 1 + Math.sin(an) * 3.5; }
        else if (f === 3) { q.tx = (i - (n - 1) / 2) * 3; q.ty = 1; }
        else { const an = i * 2.4, r = 1.5 + 0.8 * Math.sqrt(i); q.tx = Math.cos(an) * r; q.ty = 1 + Math.sin(an) * r * 0.6; }
        q.fwT = 1;
      });
      sMulT = cfg === 1 ? 1.6 : cfg === 2 ? 0.55 : 1;
      if (cfg === 3 || cfg === 4) list.forEach((q, i) => { q.sT = cfg === 3 ? q.sT * 1.3 : (i % 2 ? 1.6 : 0.6); });
      sync = c.sweep; for (const q of list) { q.art = Math.max(q.art, c.contour); if (c.dist > 0.05) q.jit = Math.max(q.jit, c.dist); if (c.sweep > 0.8) q.invT = 1 - q.invT; }
    },
    snare(W, v, c) {
      const t = W.t, list = visible(3, 34), n = Math.min(list.length, 1 + Math.round(c.shape * 4)), dir = st5(c.sweep), force = 0.7 + c.contour * 1.6;
      for (let i = 0; i < n; i++) { const s = list.splice((R() * list.length) | 0, 1)[0]; s.dieT = t; W.counts.snapped++; W.shards(s.x, s.y, s.z, s.c < 0 ? NAMES.indexOf(W.fg) : s.c, 6 + Math.round(4 * v), dir, force, Math.sign(s.x || 1), 1, 0.16, 3); }
      if (c.dist > 0.05) for (const q of visible(0, 60)) q.jit = Math.max(q.jit, c.dist * (0.6 + R() * 0.6));
    },
    hatFrom(W, i) { const l = visible(3, 30); const s = l.length ? l[(R() * l.length) | 0] : null; return s ? { x: s.x, y: s.y, z: s.z, c: s.c < 0 ? NAMES.indexOf(W.fg) : s.c } : { x: 0, y: 1, z: camZ + 12 }; },
    percAt: () => ({ x: (R() - 0.5) * 12, y: -3, z: camZ + 6 + R() * 14, dir: R() < 0.5 ? -1 : 1, vz: (R() - 0.5) * 0.4 }),
    ground: () => -3,
    axis: () => ({ x: 0, y: 1 }),
    update(W, dt, t) {
      boost *= Math.exp(-dt * 1.3); camZ += dt * 1.4 * W.speed * (1 + boost);
      while (layerNext * LZ < camZ + FAR) genLayer(W, layerNext++);
      spinV *= Math.exp(-dt * spinK); pitch += (pitchT - pitch) * ex(1.5, dt); pitchT *= Math.exp(-dt * pK); camAmp += (camAmpT - camAmp) * ex(0.8, dt); camAmpT *= Math.exp(-dt * pK); wob *= Math.exp(-dt * 0.5); sMul += (sMulT - sMul) * ex(2, dt);
      if (holdLife < 1e8 && t - holdT > holdLife) { holdLife = 1e9; sMulT = 1; sync = 0; for (const s of ST) if (s.on) s.fwT = 0; }
      for (const s of ST) {
        if (!s.on) continue;
        if (s.z < camZ - 2) { s.on = false; continue; }
        if (s.dieT < 0 && t - s.born > s.life) s.dieT = t;
        if (s.dieT > 0 && t - s.dieT > s.dd) { s.on = false; continue; }
        s.yaw += (0.15 * (s.s1 > 0 ? 1 : -1) * (1 - sync) + 0.4 * sync + spinV) * dt * W.speed;
        s.s += (s.sT - s.s) * ex(2, dt); s.inv += (s.invT - s.inv) * ex(1.5, dt); s.art *= Math.exp(-dt * 1.1); s.jit *= Math.exp(-dt * 0.12);
        s.fw += (s.fwT - s.fw) * ex(2.5, dt); s.ox += (s.oxT - s.ox) * ex(2, dt);
        s.x = s.hx + s.ox + (s.tx - s.hx - s.ox) * s.fw; s.y = s.hy + (s.ty - s.hy) * s.fw;
      }
    },
    camera(W, C) {
      const T = W.T, vis = W.vis, ox = Math.sin(T * 0.05) * 1 + camAmp * 3 * Math.sin(T * 0.37), oy = 1 + Math.sin(T * 0.07) * 0.4 + camAmp * 1.6 * Math.cos(T * 0.31);
      lookAt(C, ox, oy, camZ, ox * 0.3, 1 + vis.scale * 0.5, camZ + 10);
      C.f = Math.min(W.S.W, W.S.H) * 0.95; C.bend = 0;
    },
    background(W) {
      const ctx = W.S.ctx, bi = NAMES.indexOf(W.bg);
      ctx.fillStyle = HEX[W.bg]; ctx.fillRect(0, 0, W.S.W, W.S.H);
      W.floor(-3, TONE[bi][W.bg === 'black' ? 0 : 1], 0, camZ);
    },
    items(W) { ST.forEach((s, i) => { if (s.on) W.push(W.depth(s.x, s.y, s.z), 1, s, i); }); },
    draw(W, it) {
      const s = it.o, j = J[it.a], t = W.t, vis = W.vis, T = TPL[s.type];
      let k = s.s * sMul * (1 + vis.scale * 0.3);
      if (s.pA) { const a = t - s.pT; if (a < 1.4) k *= 1 + s.pA * Math.exp(-a * 4) * Math.cos(a * 12 * Math.max(0.3, s.el)); else s.pA = 0; }
      const draw = s.t0 > 0 ? clamp((t - s.t0) / s.dd, 0, 1) : 1, erase = s.dieT > 0 ? clamp((t - s.dieT) / s.dd, 0, 1) : 0;
      const ne = T.e.length, shown = draw * ne, gone = erase * ne;
      const cy = Math.cos(s.yaw), sy = Math.sin(s.yaw), cp = Math.cos(s.pitch + pitch), sp = Math.sin(s.pitch + pitch), inv = 1 - 2 * s.inv, jit = s.jit + vis.geom * 0.4, art = s.art + Math.abs(vis.artic) * 0.8;
      const wb = wob > 0.01 ? wob * 0.12 * Math.sin(t * 17 + s.s1 * 9) : 0, mg = 1 + Math.abs(vis.magnet) * 0.25 * Math.sin(t * 3 + s.s1 * 4);
      const el = s.t0 > 0 && draw < 1 ? elastic(draw, s.el) : 1;
      const tf = (p, vi, out) => {
        let x = p[0], y = p[1], z = p[2] * inv;
        x += jit * j[(vi * 3) % 48] * 0.35; y += jit * j[(vi * 3 + 1) % 48] * 0.35; z += jit * j[(vi * 3 + 2) % 48] * 0.35;
        const x1 = x * cy + z * sy, z1 = -x * sy + z * cy, y1 = y * cp - z1 * sp, z2 = y * sp + z1 * cp;
        out[0] = s.x + x1 * k * el * mg + wb; out[1] = s.y + y1 * k * el; out[2] = s.z + z2 * k * el; return out;
      };
      // linhas gravadas (as Constelações de Albers eram gravadas em placa): espessura quase constante
      const ci = s.c < 0 ? W.col(NAMES.indexOf(W.fg)) : W.col(s.c), col = HEX[NAMES[ci]], ctx = W.S.ctx;
      if (!W.proj(s.x, s.y, s.z, Q0)) return;
      ctx.strokeStyle = col; ctx.lineWidth = clamp(Q0[2] * 0.028 * k, 1.3, 3.4); ctx.lineCap = 'square'; ctx.beginPath();
      for (let e = 0; e < ne; e++) {
        if (e >= shown || e < gone) continue;
        const f = Math.min(1, shown - e), [a, b] = T.e[e];
        tf(T.v[a], a, V0); tf(T.v[b], b, V1);
        if (art > 0.01) { const mx = (V0[0] + V1[0]) / 2 - s.x, my = (V0[1] + V1[1]) / 2 - s.y, mz = (V0[2] + V1[2]) / 2 - s.z; V0[0] += mx * art; V0[1] += my * art; V0[2] += mz * art; V1[0] += mx * art; V1[1] += my * art; V1[2] += mz * art; }
        if (!W.proj(V0[0], V0[1], V0[2], Q0) || !W.proj(V0[0] + (V1[0] - V0[0]) * f, V0[1] + (V1[1] - V0[1]) * f, V0[2] + (V1[2] - V0[2]) * f, Q1)) continue;
        ctx.moveTo(Q0[0], Q0[1]); ctx.lineTo(Q1[0], Q1[1]);
      }
      ctx.stroke(); ctx.lineCap = 'butt';
    },
    state() { const on = ST.filter((s) => s.on); return { structures: on.length, types: on.reduce((a, s) => { a[s.type] = (a[s.type] || 0) + 1; return a; }, {}), inverted: on.filter((s) => s.inv > 0.5).length, spin: +spinV.toFixed(2), pitch: +pitch.toFixed(2), sMul: +sMul.toFixed(2), forming: on.filter((s) => s.fw > 0.5).length, camZ: +camZ.toFixed(1) }; },
    count: () => ST.reduce((n, s) => n + (s.on ? 1 : 0), 0),
  };
  return bauhausScene(canvas, spec);
}
