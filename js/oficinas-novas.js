/* OFICINAS NOVAS — sessões 10, 12, 13 e 15 (sobre o kit js/bauhaus-kit.js), a partir do estudo:
   10 PAVILHÃO (Mies van der Rohe, Barcelona 1929) — planos suspensos e continuidade espacial
   12 CATEDRAL (Lyonel Feininger, 1919) — planos facetados e arquitetura luminosa
   13 TUBOS (Marcel Breuer, B3, 1925) — linhas estruturais contínuas
   15 JARDIM (Paul Klee, 1925) — uma linha que sai pra passear: ramificação e crescimento contínuo
   Cada uma reage às 6 máquinas com os 6 knobs (COLOR, SHAPE, SWEEP, CONTOUR, DISTORTION, DECAY);
   hi-hat, figuras da PERC, a cor do ambiente na caixa, réplicas e LFO vêm do kit. Cores chapadas da
   paleta de pigmento, sem degradê nem neon. */
import { bauhausScene, HEX, NAMES, TONE, clamp, easeOut, st5, ANC, MATS, pickC, lookAt, elastic, mannequin, newJoints } from './bauhaus-kit.js';

const R = () => Math.random();
const TAU = Math.PI * 2;
const ex = (k, dt) => 1 - Math.exp(-dt * k);
const ENV7 = [["cream", "black"], ["blue", "cream"], ["black", "yellow"], ["yellow", "black"], ["red", "cream"], ["cream", "blue"], ["black", "red"]];
const LIGHT = [0, 3, 5], DARK = [1, 2, 6];
const hash = (a, b = 0) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };
const PX = new Float32Array(8), PY = new Float32Array(8), PZ = new Float32Array(8);

// =====================================================================================
// 10 — PAVILHÃO (Mies van der Rohe, Barcelona, 1929): paredes soltas de mármore, ônix, vidro e cor
// sob lajes finas que flutuam em colunas cruciformes; um espelho d'água com a estátua (de braços
// erguidos). A câmera atravessa o espaço contínuo, sem fim. Vazio e proporção.
// KICK um plano desliza pro lugar. COLOR material (os do pavilhão, ou as famílias de cor) · SHAPE o
//      plano (alto, longo e baixo, quadrado, em L, coluna em cruz) · SWEEP de onde vem (desliza no
//      próprio eixo, desce, sobe do chão, gira, vem do fundo) · CONTOUR mola · DISTORTION fora do
//      prumo · DECAY quanto fica antes de deslizar embora
// BASS a câmera plana. COLOR pra que lado · SHAPE as lajes inclinam · SWEEP trajetória · CONTOUR
//      rígido → fluido · DISTORTION tremor · DECAY quanto dura
// CHORD os planos se reorganizam: COLOR planta (livre, paralelas, cata-vento, grade, corredor) ·
//      SHAPE escala · SWEEP giro e, no fim, espelho · CONTOUR os planos se afastam · DISTORTION
//      tortos · DECAY quanto dura
// SNARE os planos de vidro e pedra se partem
// =====================================================================================
export function createPavilion(canvas) {
  const MAXP = 40, MOD = 14, MIES = [4, 6, 8, 3, 11];
  const P = Array.from({ length: MAXP }, () => ({ on: false, x: 0, z: 0, yaw: 0, hw: 1, hh: 1, th: 0.07, c: 4, kind: 0, t0: -9, from: 0, el: 0, life: 1e9, born: 0, dieT: -9, tilt: 0, hx: 0, hz: 0, hyaw: 0, tx: 0, tz: 0, tyaw: 0, fw: 0, fwT: 0, s1: 0 }));
  let camZ = 0, boost = 0, glide = 0, glideV = 0, gK = 1, roofTilt = 0, roofT = 0, camAmp = 0, camAmpT = 0, wob = 0, cK = 0.15;
  let holdT = -9, holdLife = 1e9, sMul = 1, sMulT = 1, spin = 0, spinV = 0, mirror = 0, mirrorT = 0, art = 0, artK = 1, skew = 0;
  const statue = { x: 0, y: 0.02, z: 0, yaw: Math.PI, s: 0.9, walk: 0, stride: 0, armUp: 0.9, flail: 0, crouch: 0, twist: 0, lean: 0, skew: 0, frac: 0, t: 0, cols: [3, 3, 3] }, SJ = newJoints();
  function add(W, kind, x, z, c, el, life, from, dist) {
    const p = P.find((q) => !q.on) || P.reduce((a, b) => (a.born < b.born ? a : b));
    const dims = [[0.9, 1.6], [3.2, 0.7], [1.5, 1.5], [1.8, 1.3], [0.12, 1.65]][kind];
    p.on = true; p.kind = kind; p.x = p.hx = x; p.z = p.hz = z; p.yaw = p.hyaw = R() < 0.5 ? 0 : Math.PI / 2; p.hw = dims[0]; p.hh = dims[1]; p.th = kind === 4 ? 0.12 : 0.07;
    p.c = c; p.t0 = W.t; p.from = from; p.el = el; p.life = life; p.born = W.t; p.dieT = -9; p.tilt = dist * (R() < 0.5 ? -1 : 1) * 0.3; p.fw = p.fwT = 0; p.s1 = R() * 2 - 1;
    return p;
  }
  const near = () => P.filter((p) => p.on && p.dieT < 0 && p.z > camZ + 2 && p.z < camZ + 40);
  const spec = {
    env: ENV7, envLight: LIGHT, envDark: DARK, maxFigs: 14,
    reset(W) {
      for (const p of P) p.on = false;
      camZ = 0; boost = 0; glide = glideV = 0; gK = 1; roofTilt = roofT = 0; camAmp = camAmpT = 0; wob = 0; cK = 0.15; holdT = -9; holdLife = 1e9; sMul = sMulT = 1; spin = spinV = 0; mirror = mirrorT = 0; art = 0; artK = 1; skew = 0;
      Object.assign(W.counts, { planes: 0, shattered: 0, layouts: 0 });
      for (let i = 0; i < 10; i++) { const p = add(W, (R() * 4) | 0, (R() - 0.5) * 12, 6 + i * 3.5, MIES[(R() * 5) | 0], 0, 1e9, 0, 0); p.t0 = -9; }
    },
    kick(W, v, c) {
      const k = st5(c.color), cI = k ? pickC(R, MATS[k]) : MIES[(R() * 5) | 0], kind = st5(c.shape), from = st5(c.sweep);
      const x = (R() < 0.5 ? -1 : 1) * (1.2 + R() * 4.5) + (c.pan || 0) * 3, z = camZ + 10 + R() * 14;
      const p = add(W, kind, x, z, cI, c.contour, ANC(c.decay, [1.5, 4, 12, 40, 1e9]), from, c.dist);
      if (kind === 3) { const q = add(W, 0, x + Math.cos(p.yaw) * p.hw, z - Math.sin(p.yaw) * p.hw, cI, c.contour, p.life, from, c.dist); q.yaw = q.hyaw = p.yaw + Math.PI / 2; q.hw = 1.1; q.hh = p.hh; }
      boost = Math.min(1.5, boost + 0.1 * v); W.counts.planes++;
    },
    bass(W, v, c) {
      const dir = c.color > 0.5 ? -1 : 1;
      glideV += dir * (0.8 + 1.6 * v); gK = ANC(c.contour, [2.4, 1.6, 1, 0.6, 0.3]) * ANC(c.decay, [3, 1.8, 1, 0.55, 0.3]);
      roofT = dir * c.shape * 0.25; camAmpT = c.sweep; wob = Math.max(wob, c.dist); cK = ANC(c.decay, [1.2, 0.5, 0.15, 0.05, 0.01]);
      boost = Math.min(2, boost + 0.25 + 0.3 * v);
    },
    chord(W, v, c) {
      const f = st5(c.color), list = near().sort((a, b) => a.z - b.z).slice(0, 12), cz = camZ + 14, n = list.length;
      holdT = W.t; holdLife = ANC(c.decay, [0.8, 2, 6, 16, 1e9]); W.counts.layouts++;
      list.forEach((p, i) => {
        if (f === 0) { p.tx = p.hx + (R() - 0.5) * 4; p.tz = p.hz + (R() - 0.5) * 3; p.tyaw = p.hyaw + (R() < 0.5 ? Math.PI / 2 : 0); }
        else if (f === 1) { p.tx = (i - (n - 1) / 2) * 2.4; p.tz = cz; p.tyaw = Math.PI / 2; }
        else if (f === 2) { const a = (i % 4) * Math.PI / 2, r = 1.6 + Math.floor(i / 4) * 2.2; p.tx = Math.cos(a) * r; p.tz = cz + Math.sin(a) * r; p.tyaw = a; }
        else if (f === 3) { p.tx = ((i % 4) - 1.5) * 3.2; p.tz = cz - 3 + Math.floor(i / 4) * 3.5; p.tyaw = (i % 2) * Math.PI / 2; }
        else { p.tx = (i % 2 ? 1 : -1) * 2.6; p.tz = cz - 6 + Math.floor(i / 2) * 2.6; p.tyaw = 0; }
        p.fwT = 1;
      });
      sMulT = [1, 1.35, 0.7, 1, 1.15][st5(c.shape)]; spinV += c.sweep * 0.9 * (R() < 0.5 ? -1 : 1); if (c.sweep > 0.8) mirrorT = 1 - mirrorT;
      art = Math.max(art, c.contour); artK = ANC(c.decay, [3, 1.8, 1.1, 0.5, 0.2]); skew = Math.max(skew, c.dist);
    },
    snare(W, v, c) {
      const t = W.t, list = near(), n = Math.min(list.length, 1 + Math.round(c.shape * 4)), dir = st5(c.sweep), force = 0.7 + c.contour * 1.6;
      for (let i = 0; i < n; i++) { const p = list.splice((R() * list.length) | 0, 1)[0]; p.dieT = t; W.counts.shattered++; W.shards(p.x, p.hh, p.z, p.c, 8 + Math.round(6 * v), dir, force, Math.sign(p.x || 1), 1, 0.2); }
      if (c.dist > 0.05) for (const p of near()) p.tilt = (p.tilt || 0) + c.dist * 0.25 * (R() < 0.5 ? -1 : 1);
    },
    hatFrom() { const l = near(); const p = l.length ? l[(R() * l.length) | 0] : null; return p ? { x: p.x, y: p.hh * 2, z: p.z, c: p.c } : { x: (R() - 0.5) * 6, y: 2, z: camZ + 10 }; },
    percAt: () => ({ x: (R() - 0.5) * 8, y: 0, z: camZ + 6 + R() * 10, dir: R() < 0.5 ? -1 : 1, vz: (R() - 0.5) * 0.4 }),
    axis: () => ({ x: 0, y: 1.5 }),
    update(W, dt, t) {
      boost *= Math.exp(-dt * 1.2); camZ += dt * 1.3 * W.speed * (1 + boost);
      glideV *= Math.exp(-dt * gK); glide += glideV * dt; glide *= Math.exp(-dt * 0.15);
      roofTilt += (roofT - roofTilt) * ex(1.2, dt); roofT *= Math.exp(-dt * cK); camAmp += (camAmpT - camAmp) * ex(0.8, dt); camAmpT *= Math.exp(-dt * cK); wob *= Math.exp(-dt * 0.5);
      sMul += (sMulT - sMul) * ex(2, dt); spinV *= Math.exp(-dt * 0.4); spin += spinV * dt; mirror += (mirrorT - mirror) * ex(2, dt); art *= Math.exp(-dt * artK); skew *= Math.exp(-dt * 0.15);
      if (holdLife < 1e8 && t - holdT > holdLife) { holdLife = 1e9; sMulT = 1; for (const p of P) p.fwT = 0; }
      for (const p of P) {
        if (!p.on) continue;
        if (p.z < camZ - 6) { p.on = false; continue; }
        if (p.dieT < 0 && t - p.born > p.life) p.dieT = t;
        if (p.dieT > 0 && t - p.dieT > 0.7) { p.on = false; continue; }
        p.fw += (p.fwT - p.fw) * ex(2.2, dt);
        p.x = p.hx + (p.tx - p.hx) * p.fw; p.z = p.hz + (p.tz - p.hz) * p.fw; p.yaw = p.hyaw + (p.tyaw - p.hyaw) * p.fw;
      }
      // mantém o pavilhão povoado: quando a câmera avança, planos novos entram lá na frente
      if (near().length < 8) { const p = add(W, (R() * 4) | 0, (R() - 0.5) * 12, camZ + 34 + R() * 6, MIES[(R() * 5) | 0], 0.2, 1e9, 4, 0); p.t0 = t; }
    },
    camera(W, C) {
      const T = W.T, vis = W.vis, sx = Math.sin(T * 0.09) * (1 + camAmp * 4) + glide;
      lookAt(C, sx, 1.55 + camAmp * 1.2 * Math.sin(T * 0.17) - vis.scale * 0.4, camZ, sx * 0.4 + Math.sin(T * 0.05) * 2, 1.3, camZ + 10);
      C.f = Math.min(W.S.W, W.S.H) * 0.78; C.bend = 0;
    },
    background(W) {
      const ctx = W.S.ctx, bi = NAMES.indexOf(W.bg);
      ctx.fillStyle = HEX[W.bg]; ctx.fillRect(0, 0, W.S.W, W.S.H);
      W.floor(0, TONE[bi][W.bg === 'black' ? 0 : 1], 0, camZ);
      // o piso de travertino: juntas a cada 2 (só perto)
      const jc = TONE[bi][W.bg === 'black' ? 1 : 2];
      for (let z = Math.ceil(camZ / 2) * 2; z < camZ + 34; z += 2) W.line(-14, 0.003, z, 14, 0.003, z, 0.02, jc);
      for (let x = -12; x <= 12; x += 2) W.line(x, 0.003, camZ, x, 0.003, camZ + 34, 0.02, jc);
    },
    items(W) {
      for (const p of P) if (p.on) W.push(W.depth(p.x, p.hh, p.z), 1, p);
      // os módulos fixos: laje + colunas cruciformes; espelho d'água com a estátua
      for (let k = Math.floor((camZ - 4) / MOD); k * MOD < camZ + 44; k++) {
        W.push(W.depth((hash(k) - 0.5) * 6, 3.2, k * MOD + 6), 2, null, k);
        if (k % 2 === 0) W.push(W.depth(4.5, 0.01, k * MOD + 3), 3, null, k);
      }
    },
    draw(W, it) {
      const t = W.t, vis = W.vis;
      if (it.k === 2) {   // a laje que flutua e as colunas em cruz (cromo)
        const k = it.a, x = (hash(k) - 0.5) * 6, z = k * MOD + 6, hw = 4 + hash(k, 1) * 3, hd = 3 + hash(k, 2) * 2.5, col = W.col(10);
        for (const [dx, dz] of [[-hw * 0.6, -hd * 0.5], [hw * 0.6, hd * 0.5]]) { W.box(x + dx, 1.6, z + dz, 0.11, 1.6, 0.03, 0, 0, 0, col); W.box(x + dx, 1.6, z + dz, 0.03, 1.6, 0.11, 0, 0, 0, col); }
        W.box(x, 3.25, z, hw, 0.08, hd, 0, roofTilt, 0, W.col(hash(k, 3) < 0.7 ? 4 : 11));
        return;
      }
      if (it.k === 3) {   // o espelho d'água e a estátua de braços erguidos
        const k = it.a, z = k * MOD + 3;
        W.quad(2.6, 0.006, z - 2, 6.4, 0.006, z - 2, 6.4, 0.006, z + 2, 2.6, 0.006, z + 2, TONE[1][2]);
        statue.x = 5.4; statue.z = z + 1.2; statue.t = t; statue.armUp = 0.85 + Math.sin(t * 0.6 + k) * 0.1; mannequin(W, statue, SJ);
        return;
      }
      const p = it.o;
      let k = p.t0 > 0 ? elastic(clamp((t - p.t0) / 0.7, 0, 1), p.el) : 1;
      if (p.dieT > 0) k *= Math.max(0, 1 - (t - p.dieT) / 0.7);
      const s = sMul * (1 + vis.scale * 0.25);
      let x = p.x * (1 + art * 0.6), z = p.z, y = p.hh * s, yaw = p.yaw + spin * (p.s1 > 0 ? 1 : -1), tilt = p.tilt + skew * 0.3 * p.s1 + vis.geom * 0.2;
      if (mirror > 0.01) x = x * (1 - 2 * mirror);
      // de onde vem (SWEEP do kick)
      const u = 1 - k;
      if (p.from === 0) x += Math.cos(yaw) * u * 6; else if (p.from === 1) y += u * 4; else if (p.from === 2) y -= u * p.hh * s * 2; else if (p.from === 3) yaw += u * 3; else z += u * 12;
      if (k < 0.02) return;
      const hh = p.hh * s * (p.from === 2 ? Math.max(0.05, k) : 1);
      if (wob > 0.01) x += Math.sin(t * 19 + p.s1 * 9) * wob * 0.05;
      const ci = W.col(p.c);
      if (p.kind === 4) { W.box(x, y, z, 0.12, hh, 0.03, yaw, tilt, 0, ci); W.box(x, y, z, 0.03, hh, 0.12, yaw, tilt, 0, ci); return; }
      W.box(x, y, z, p.hw * s * (1 + Math.abs(vis.magnet) * 0.2), hh, p.th, yaw, tilt, 0, ci);
    },
    state() { const on = P.filter((p) => p.on); return { planes: on.length, kinds: on.reduce((a, p) => { a[p.kind] = (a[p.kind] || 0) + 1; return a; }, {}), glide: +glide.toFixed(2), roof: +roofTilt.toFixed(2), mirror: +mirror.toFixed(2), sMul: +sMul.toFixed(2), camZ: +camZ.toFixed(1) }; },
    count: () => P.reduce((n, p) => n + (p.on ? 1 : 0), 0),
  };
  return bauhausScene(canvas, spec);
}

// =====================================================================================
// 12 — CATEDRAL (Lyonel Feininger, a xilogravura do manifesto, 1919): torres de cristal feitas de
// planos facetados, raios de luz em cunha cortando o céu e as três estrelas no alto (pintura,
// escultura, arquitetura). Uma fila de catedrais até o horizonte.
// KICK nasce uma faceta e a catedral cresce; os raios acendem. COLOR paleta das facetas · SHAPE a
//      faceta (estilhaço, losango, agulha, arco, estrela) · SWEEP onde (esquerda, direita, centro,
//      topo, livre) e o rumo dos raios · CONTOUR crescimento elástico · DISTORTION facetas tortas ·
//      DECAY quanto a faceta dura
// BASS os raios varrem o céu. COLOR sentido · SHAPE inclinação dos raios · SWEEP trajetória da
//      câmera · CONTOUR rígido → fluido · DISTORTION tremor · DECAY quanto dura
// CHORD a arquitetura se reorganiza: COLOR (uma catedral, três torres, nave, anel, escada) · SHAPE
//      proporções · SWEEP torção e, no fim, de cabeça pra baixo · CONTOUR as facetas se afastam ·
//      DISTORTION tortas · DECAY quanto dura · as três estrelas acendem
// SNARE as facetas se partem
// =====================================================================================
export function createCathedral(canvas) {
  const MAXF = 170, MOD = 16;
  const F = Array.from({ length: MAXF }, () => ({ on: false, ck: 0, kind: 0, a: 0, r: 0, y: 0, h: 1, w: 0.5, c: 0, t0: -9, el: 0, life: 1e9, born: 0, dieT: -9, jag: 0, s1: 0 }));
  let camZ = 0, boost = 0, rayA = 0, rayV = 0, rayK = 1, rayTilt = 0, rayTiltT = 0, rayT = -9, rayDir = 1, camAmp = 0, camAmpT = 0, wob = 0, cK = 0.15;
  let layout = 0, holdT = -9, holdLife = 1e9, ysc = 1, yscT = 1, twist = 0, twistT = 0, inv = 0, invT = 0, art = 0, artK = 1, skew = 0, starT = -9, glowLife = 2;
  const height = new Float32Array(64);                       // altura de cada catedral (cresce com as facetas)
  const CX = [0, 0, 0], ck = (z) => Math.round(z / MOD);
  // onde fica a catedral k (e as torres dela) conforme a planta do CHORD
  function towerPos(k, j, out) {
    const z = k * MOD + 8;
    if (layout === 1) { out[0] = (j % 3 - 1) * 4.5; out[2] = z + (j % 3 === 1 ? 2 : 0); }
    else if (layout === 2) { out[0] = (j % 2 ? 1 : -1) * 4; out[2] = z + Math.floor(j / 2) * 3 - 3; }
    else if (layout === 3) { const a = (j % 5) / 5 * TAU; out[0] = Math.cos(a) * 5; out[2] = z + Math.sin(a) * 5; }
    else if (layout === 4) { out[0] = (j % 4 - 1.5) * 2.6; out[2] = z + (j % 4) * 2; }
    else { out[0] = (hash(k) - 0.5) * 3; out[2] = z; }
    return out;
  }
  function add(W, k, kind, c, el, life, where, jag) {
    const f = F.find((q) => !q.on) || F.reduce((a, b) => (a.born < b.born ? a : b));
    const hk = height[((k % 64) + 64) % 64];
    f.on = true; f.ck = k; f.kind = kind; f.c = c; f.t0 = W.t; f.el = el; f.life = life; f.born = W.t; f.dieT = -9; f.jag = jag; f.s1 = R() * 2 - 1;
    f.a = where === 0 ? Math.PI * (0.6 + R() * 0.8) : where === 1 ? Math.PI * (-0.4 + R() * 0.8) : where === 2 ? (R() < 0.5 ? -0.5 : 0.5) * Math.PI + (R() - 0.5) * 0.6 : R() * TAU;
    f.r = where === 3 ? 0.2 + R() * 0.5 : 0.6 + R() * 2; f.y = where === 3 ? hk + 0.5 : R() * Math.max(1, hk) * 0.9 + 0.3;
    f.h = kind === 2 ? 3 + R() * 2.5 : 1.3 + R() * 1.9; f.w = kind === 2 ? 0.5 : 0.75 + R() * 1;
    height[((k % 64) + 64) % 64] = Math.min(16, hk + (where === 3 || kind === 2 ? 0.6 : 0.25));
    return f;
  }
  const visible = () => F.filter((f) => f.on && f.dieT < 0 && f.ck * MOD > camZ - 4 && f.ck * MOD < camZ + 46);
  const spec = {
    env: [["blue", "yellow"], ["black", "cream"], ["cream", "black"], ["black", "yellow"], ["red", "cream"], ["blue", "cream"], ["yellow", "black"]], envLight: [2, 6], envDark: [0, 1, 3, 4, 5], maxFigs: 12,
    reset(W) {
      for (const f of F) f.on = false; height.fill(0);
      camZ = 0; boost = 0; rayA = 0; rayV = 0; rayK = 1; rayTilt = rayTiltT = 0; rayT = -9; camAmp = camAmpT = 0; wob = 0; cK = 0.15;
      layout = 0; holdT = -9; holdLife = 1e9; ysc = yscT = 1; twist = twistT = 0; inv = invT = 0; art = 0; artK = 1; skew = 0; starT = -9;
      Object.assign(W.counts, { facets: 0, shattered: 0, layouts: 0, rays: 0 });
      for (let k = 0; k < 4; k++) for (let i = 0; i < 26; i++) { const f = add(W, k, i % 9 === 0 ? 2 : (R() * 3) | 0, [1, 4, 2, 3, 0][(R() * 5) | 0], 0, 1e9, i % 6 === 5 ? 3 : (R() * 3) | 0, 0); f.t0 = -9; }
    },
    kick(W, v, c) {
      const k = Math.max(ck(camZ + 10), ck(camZ) + 1), m = st5(c.color), where = st5(c.sweep);
      for (let i = 0; i < 2; i++) add(W, k, st5(c.shape), m ? pickC(R, MATS[m]) : [1, 4, 2, 3, 0][(R() * 5) | 0], c.contour, ANC(c.decay, [1.5, 4, 12, 40, 1e9]), where, c.dist);
      rayT = W.t; rayDir = where === 0 ? -1 : where === 1 ? 1 : rayDir; W.counts.facets += 2; W.counts.rays++;
      boost = Math.min(1.5, boost + 0.1 * v);
    },
    bass(W, v, c) {
      const dir = c.color > 0.5 ? -1 : 1;
      rayV += dir * (0.6 + 1.4 * v); rayK = ANC(c.contour, [2.4, 1.6, 1, 0.6, 0.3]) * ANC(c.decay, [3, 1.8, 1, 0.55, 0.3]);
      rayTiltT = dir * c.shape * 0.7; camAmpT = c.sweep; wob = Math.max(wob, c.dist); cK = ANC(c.decay, [1.2, 0.5, 0.15, 0.05, 0.01]);
      boost = Math.min(2, boost + 0.2 + 0.3 * v);
    },
    chord(W, v, c) {
      layout = st5(c.color); holdT = W.t; holdLife = ANC(c.decay, [0.8, 2, 6, 16, 1e9]); starT = W.t; glowLife = ANC(c.decay, [0.25, 0.7, 2, 4, 8]); W.counts.layouts++;
      yscT = [1, 1.5, 0.65, 1.2, 0.85][st5(c.shape)]; twistT = c.sweep * 1.4 * (R() < 0.5 ? -1 : 1); if (c.sweep > 0.8) invT = 1 - invT;
      art = Math.max(art, c.contour); artK = ANC(c.decay, [3, 1.8, 1.1, 0.5, 0.2]); skew = Math.max(skew, c.dist);
    },
    snare(W, v, c) {
      const t = W.t, list = visible(), n = Math.min(list.length, 2 + Math.round(c.shape * 8)), dir = st5(c.sweep), force = 0.7 + c.contour * 1.6;
      for (let i = 0; i < n; i++) { const f = list.splice((R() * list.length) | 0, 1)[0]; f.dieT = t; W.counts.shattered++; towerPos(f.ck, 0, CX); W.shards(CX[0] + Math.cos(f.a) * f.r, f.y + f.h / 2, CX[2] + Math.sin(f.a) * f.r, f.c, 5, dir, force, f.s1 > 0 ? 1 : -1, 1, 0.18); }
      if (c.dist > 0.05) for (const f of visible()) f.jag = Math.max(f.jag, c.dist * (0.5 + R() * 0.5));
    },
    hatFrom() { const l = visible(); const f = l.length ? l[(R() * l.length) | 0] : null; if (!f) return { x: 0, y: 3, z: camZ + 12 }; towerPos(f.ck, 0, CX); return { x: CX[0] + Math.cos(f.a) * f.r, y: f.y + f.h, z: CX[2] + Math.sin(f.a) * f.r, c: f.c }; },
    percAt: () => ({ x: (R() - 0.5) * 10, y: 0, z: camZ + 6 + R() * 10, dir: R() < 0.5 ? -1 : 1, vz: (R() - 0.5) * 0.4 }),
    axis: () => ({ x: 0, y: 4 }),
    focus: () => { towerPos(ck(camZ + 14), 0, CX); return { x: CX[0], y: height[((ck(camZ + 14) % 64) + 64) % 64] * ysc + 1, z: CX[2], r: 1.2 }; },
    update(W, dt, t) {
      boost *= Math.exp(-dt * 1.2); camZ += dt * 0.9 * W.speed * (1 + boost);
      rayV *= Math.exp(-dt * rayK); rayA += (0.05 + rayV) * dt; rayTilt += (rayTiltT - rayTilt) * ex(1.2, dt); rayTiltT *= Math.exp(-dt * cK);
      camAmp += (camAmpT - camAmp) * ex(0.8, dt); camAmpT *= Math.exp(-dt * cK); wob *= Math.exp(-dt * 0.5);
      ysc += (yscT - ysc) * ex(2, dt); twist += (twistT - twist) * ex(1.5, dt); inv += (invT - inv) * ex(1.5, dt); art *= Math.exp(-dt * artK); skew *= Math.exp(-dt * 0.15);
      if (holdLife < 1e8 && t - holdT > holdLife) { holdLife = 1e9; yscT = 1; twistT = 0; layout = 0; }
      for (const f of F) {
        if (!f.on) continue;
        if (f.ck * MOD < camZ - 10) { f.on = false; height[((f.ck % 64) + 64) % 64] = 0; continue; }
        if (f.dieT < 0 && t - f.born > f.life) f.dieT = t;
        if (f.dieT > 0 && t - f.dieT > 0.5) f.on = false;
      }
      // catedrais novas lá na frente, já com o corpo
      const kf = ck(camZ + 44);
      if (height[((kf % 64) + 64) % 64] < 2) for (let i = 0; i < 12; i++) { const f = add(W, kf, i % 6 === 0 ? 2 : (R() * 3) | 0, [1, 4, 2, 3, 0][(R() * 5) | 0], 0.2, 1e9, i % 5 === 4 ? 3 : (R() * 3) | 0, 0); f.t0 = t + i * 0.04; }
    },
    camera(W, C) {
      const T = W.T, vis = W.vis, a = Math.sin(T * 0.11) * (0.25 + camAmp * 0.9);
      lookAt(C, Math.sin(a) * 8, 1.4 + camAmp * 2 * Math.sin(T * 0.13) - vis.scale * 0.5, camZ - Math.cos(a) * 2, 0, 5.2, camZ + 14);
      C.f = Math.min(W.S.W, W.S.H) * 0.86; C.bend = 0;
    },
    background(W) {
      const ctx = W.S.ctx, Wd = W.S.W, Hd = W.S.H, bi = NAMES.indexOf(W.bg), fi = W.col(NAMES.indexOf(W.fg));
      ctx.fillStyle = HEX[W.bg]; ctx.fillRect(0, 0, Wd, Hd);
      // o céu prismático: cunhas de luz que partem do alto (os raios de Feininger)
      const fl = W.t - rayT, gl = W.t - starT, on = Math.max(fl < 0.8 ? 1 - fl / 0.8 : 0, gl < glowLife ? 1 - gl / glowLife : 0);   // kick e chord acendem os raios
      for (let i = 0; i < 5; i++) {
        const a = rayA * (i % 2 ? 1 : -1) * 0.5 + (i - 2) * 0.32 + rayTilt, w = 0.05 + (i % 3) * 0.03 + on * 0.04, ox = Wd * (0.5 + (i - 2) * 0.16 + rayDir * on * 0.05);
        ctx.fillStyle = TONE[fi][i % 2 ? 0 : 1]; ctx.beginPath(); ctx.moveTo(ox, -10);
        ctx.lineTo(ox + Math.tan(a - w) * Hd * 1.2, Hd * 1.1); ctx.lineTo(ox + Math.tan(a + w) * Hd * 1.2, Hd * 1.1); ctx.closePath(); ctx.fill();
      }
      W.floor(0, TONE[bi][W.bg === 'black' ? 0 : 2], 0, camZ);
    },
    items(W) {
      for (const f of F) if (f.on && f.ck * MOD > camZ - 6 && f.ck * MOD < camZ + 50) { towerPos(f.ck, (f.s1 * 7 + 7) | 0, CX); W.push(W.depth(CX[0] + Math.cos(f.a) * f.r, f.y, CX[2] + Math.sin(f.a) * f.r), 1, f); }
      const kn = ck(camZ + 14); W.push(W.depth(0, 12, kn * MOD + 8) + 50, 2, null, kn);   // as estrelas (no céu, atrás de tudo)
    },
    draw(W, it) {
      const t = W.t, vis = W.vis;
      if (it.k === 2) {   // as três estrelas, sobre a catedral da frente
        const k = it.a, lit = t - starT < glowLife ? 1 : 0; towerPos(k, 0, CX);
        const top = height[((k % 64) + 64) % 64] * ysc + 2.5;
        for (let j = 0; j < 3; j++) {
          const cx = CX[0] + (j - 1) * 1.5, cy = top + (j === 1 ? 1.2 : 0.4), r = (j === 1 ? 0.6 : 0.42) * (1 + lit * 0.25 * Math.sin(t * 6 + j));
          for (let q = 0; q < 8; q++) { const a = q / 8 * TAU + t * 0.1, rr = q % 2 ? r * 0.42 : r; PX[q] = cx + Math.cos(a) * rr; PY[q] = cy + Math.sin(a) * rr; PZ[q] = CX[2]; }
          W.poly(PX, PY, PZ, 8, HEX[NAMES[W.col(lit ? 2 : 4)]]);
        }
        return;
      }
      const f = it.o;
      let k = f.t0 > 0 ? (t < f.t0 ? 0 : elastic(clamp((t - f.t0) / 0.6, 0, 1), f.el)) : 1;
      if (f.dieT > 0) k *= Math.max(0, 1 - (t - f.dieT) / 0.5);
      if (k < 0.02) return;
      towerPos(f.ck, (f.s1 * 7 + 7) | 0, CX);
      const a = f.a + twist * (f.y / 8), rr = f.r * (1 + art * 0.9 + Math.abs(vis.artic) * 0.5), cx = CX[0] + Math.cos(a) * rr, cz = CX[2] + Math.sin(a) * rr;
      let y0 = f.y * ysc, h = f.h * ysc * k * (1 + vis.scale * 0.2), w = f.w * k * (1 + Math.abs(vis.magnet) * 0.25);
      if (inv > 0.001) { const top = 16 * ysc; y0 = y0 + (top - 2 * y0 - h) * inv; }
      const jg = f.jag + skew * 0.5 + vis.geom * 0.3, wb = wob > 0.01 ? Math.sin(t * 17 + f.s1 * 9) * wob * 0.06 : 0;
      const tx = -Math.sin(a), tz = Math.cos(a), sk = (j) => (hash(f.s1 * 100 + j) - 0.5) * jg;   // tangente (a faceta fica de frente pro centro)
      const ci = W.col(f.c), T = TONE[ci], col = T[(f.s1 > 0.3 ? 0 : f.s1 > -0.3 ? 1 : 2)];
      let n = 4;
      if (f.kind === 0) { n = 3; PX[0] = cx - tx * w + sk(1); PY[0] = y0; PZ[0] = cz - tz * w; PX[1] = cx + tx * w; PY[1] = y0 + sk(2) * 0.5; PZ[1] = cz + tz * w; PX[2] = cx + tx * w * 0.3 * f.s1 + sk(3) + wb; PY[2] = y0 + h; PZ[2] = cz + tz * w * 0.3 * f.s1; }
      else if (f.kind === 1) { PX[0] = cx; PY[0] = y0; PZ[0] = cz; PX[1] = cx + tx * w + sk(1); PY[1] = y0 + h / 2; PZ[1] = cz + tz * w; PX[2] = cx + wb; PY[2] = y0 + h; PZ[2] = cz; PX[3] = cx - tx * w + sk(2); PY[3] = y0 + h / 2; PZ[3] = cz - tz * w; }
      else if (f.kind === 2) { n = 3; PX[0] = cx - tx * w; PY[0] = y0; PZ[0] = cz - tz * w; PX[1] = cx + tx * w; PY[1] = y0; PZ[1] = cz + tz * w; PX[2] = cx + sk(1) + wb; PY[2] = y0 + h * 1.4; PZ[2] = cz; }
      else if (f.kind === 3) { n = 8; for (let q = 0; q < 8; q++) { const b = q / 7 * Math.PI; PX[q] = cx + tx * Math.cos(b) * w + sk(q) * 0.3; PY[q] = y0 + Math.sin(b) * h * 0.7; PZ[q] = cz + tz * Math.cos(b) * w; } }
      else { n = 8; for (let q = 0; q < 8; q++) { const b = q / 8 * TAU, r = q % 2 ? w * 0.4 : w; PX[q] = cx + tx * Math.cos(b) * r; PY[q] = y0 + h / 2 + Math.sin(b) * r; PZ[q] = cz + tz * Math.cos(b) * r; } }
      W.poly(PX, PY, PZ, n, col);
    },
    state() { const on = F.filter((f) => f.on); return { facetsOn: on.length, kinds: on.reduce((a, f) => { a[f.kind] = (a[f.kind] || 0) + 1; return a; }, {}), layout, ysc: +ysc.toFixed(2), inverted: inv > 0.5, ray: +rayA.toFixed(2), camZ: +camZ.toFixed(1) }; },
    count: () => F.reduce((n, f) => n + (f.on ? 1 : 0), 0),
  };
  return bauhausScene(canvas, spec);
}

// =====================================================================================
// 13 — TUBOS (Marcel Breuer, a cadeira B3, 1925): um tubo de aço contínuo desenha cadeiras,
// banquinhos e mesas, peça por peça, numa fila de pedestais; quando o quadro fecha, as tiras de
// couro e lona se esticam. Linhas estruturais contínuas, junções coerentes.
// KICK o tubo avança (mais um trecho). COLOR cor das tiras · SHAPE a próxima peça (B3, balanço,
//      banquinho, mesa, estante) · SWEEP de que lado a peça é vista (giro) · CONTOUR o tubo dobra
//      com mola · DISTORTION curvas irregulares · DECAY quanto a peça pronta fica
// BASS as peças giram nos pedestais. COLOR sentido · SHAPE inclinação · SWEEP trajetória da câmera ·
//      CONTOUR rígido → fluido · DISTORTION tremor · DECAY quanto dura
// CHORD o arranjo muda: COLOR (fila, roda, pilha, grade, pares espelhados) · SHAPE escala · SWEEP
//      giro e, no fim, de cabeça pra baixo · CONTOUR vista explodida · DISTORTION tortas · DECAY
// SNARE as tiras se soltam e voam (e voltam)
// =====================================================================================
export function createTubes(canvas) {
  const SP = 6, MAXC = 10;
  // cada peça: o caminho do tubo (pontos x,y,z) e as tiras [i0, i1, i2, i3] (cantos no caminho)
  const TPL = [
    { p: [[-0.5, 0, -0.5], [-0.5, 0, 0.5], [-0.5, 0.75, 0.5], [-0.5, 0.75, -0.3], [-0.5, 1.2, -0.45], [0.5, 1.2, -0.45], [0.5, 0.75, -0.3], [0.5, 0.75, 0.5], [0.5, 0, 0.5], [0.5, 0, -0.5], [-0.5, 0, -0.5], [-0.5, 0.45, -0.45], [0.5, 0.45, -0.45]], s: [[3, 4, 5, 6], [11, 12, 7, 2]] },
    { p: [[-0.45, 1.25, -0.45], [-0.45, 0.48, -0.42], [-0.45, 0.48, 0.42], [-0.45, 0.02, 0.48], [-0.45, 0.02, -0.4], [0.45, 0.02, -0.4], [0.45, 0.02, 0.48], [0.45, 0.48, 0.42], [0.45, 0.48, -0.42], [0.45, 1.25, -0.45], [-0.45, 1.25, -0.45]], s: [[1, 2, 7, 8], [0, 1, 8, 9]] },
    { p: [[-0.35, 0, -0.35], [-0.35, 0.55, -0.35], [0.35, 0.55, -0.35], [0.35, 0, -0.35], [0.35, 0, 0.35], [0.35, 0.55, 0.35], [-0.35, 0.55, 0.35], [-0.35, 0, 0.35]], s: [[1, 2, 5, 6]] },
    { p: [[-0.9, 0, -0.5], [-0.9, 0.8, -0.5], [-0.9, 0.8, 0.5], [-0.9, 0, 0.5], [0.9, 0, 0.5], [0.9, 0.8, 0.5], [0.9, 0.8, -0.5], [0.9, 0, -0.5], [-0.9, 0, -0.5]], s: [[1, 2, 5, 6]] },
    { p: [[-0.7, 0, -0.25], [-0.7, 1.9, -0.25], [0.7, 1.9, -0.25], [0.7, 0, -0.25], [0.7, 0.65, -0.25], [-0.7, 0.65, -0.25], [-0.7, 1.3, -0.25], [0.7, 1.3, -0.25]], s: [[5, 4, 7, 6]] },
  ];
  const CN = Array.from({ length: MAXC }, () => ({ on: false, slot: 0, tpl: 0, n: 0, nT: 0, sc: 1, c: 3, yaw: 0, el: 0, jag: 0, doneT: -9, life: 1e9, dieT: -9, tearT: -9, back: 1, segT: new Float32Array(16), s1: 0, lean: 0 }));
  let slot = 0, cur = null, nextTpl = 0, spinA = 0, spinV = 0, spinK = 1, tilt = 0, tiltT = 0, camAmp = 0, camAmpT = 0, wob = 0, cK = 0.15, camS = 0;
  let layout = 0, holdT = -9, holdLife = 1e9, sMul = 1, sMulT = 1, inv = 0, invT = 0, art = 0, artK = 1, skew = 0, rot = 0, rotV = 0, restT = -9, restDur = 0.7;
  const POS = [0, 0, 0];
  function startPiece(W, tpl) {
    const c = CN.find((q) => !q.on) || CN.reduce((a, b) => (a.slot < b.slot ? a : b));
    c.on = true; c.slot = slot++; c.tpl = tpl; c.n = 0; c.nT = 0; c.sc = 1; c.c = 3; c.yaw = -0.6; c.el = 0; c.jag = 0; c.doneT = -9; c.life = 1e9; c.dieT = -9; c.tearT = -9; c.back = 1; c.segT.fill(-9); c.s1 = R() * 2 - 1; c.lean = 0;
    cur = c; return c;
  }
  // onde fica o pedestal da peça (conforme o arranjo do CHORD)
  function placeOf(c, out) {
    const i = c.slot;
    if (layout === 1) { const a = i * 0.9; out[0] = Math.cos(a) * 3.2; out[1] = 0; out[2] = camS + 4 + Math.sin(a) * 3.2; }
    else if (layout === 2) { out[0] = 0; out[1] = ((i % 4) * 1.5); out[2] = -i * SP * 0.5; }
    else if (layout === 3) { out[0] = ((i % 3) - 1) * 2.6; out[1] = 0; out[2] = -Math.floor(i / 3) * 3 + 2; }
    else if (layout === 4) { out[0] = (i % 2 ? 1 : -1) * 1.4; out[1] = 0; out[2] = -Math.floor(i / 2) * SP * 0.6; }
    else { out[0] = 0; out[1] = 0; out[2] = -i * SP; }   // a peça nova na frente; as prontas vão ficando lá adiante
    return out;
  }
  const spec = {
    env: ENV7, envLight: LIGHT, envDark: DARK, maxFigs: 12, pieceScale: 0.55,
    reset(W) {
      for (const c of CN) c.on = false;
      restT = -9; restDur = 0.7; slot = 0; cur = null; nextTpl = 0; spinA = 0; spinV = 0; spinK = 1; tilt = tiltT = 0; camAmp = camAmpT = 0; wob = 0; cK = 0.15; camS = 0;
      layout = 0; holdT = -9; holdLife = 1e9; sMul = sMulT = 1; inv = invT = 0; art = 0; artK = 1; skew = 0; rot = rotV = 0;
      Object.assign(W.counts, { segments: 0, built: 0, torn: 0, layouts: 0 });
      for (let i = 0; i < 3; i++) { const c = startPiece(W, i % TPL.length); c.n = c.nT = TPL[c.tpl].p.length - 1; c.doneT = -9; c.c = [3, 0, 1][i]; c.segT.fill(-99); }
      startPiece(W, 3); camS = -cur.slot * SP;
    },
    kick(W, v, c) {
      const t = W.t, sh = st5(c.shape);
      if (!cur) startPiece(W, nextTpl);
      if (sh && cur.n < 2 && cur.tpl !== sh) cur.tpl = sh;   // a peça mal começou: já vira a escolhida
      nextTpl = sh || (cur.tpl + 1) % TPL.length;
      const L = TPL[cur.tpl].p.length - 1, add = 2 + Math.round(v);
      for (let i = 0; i < add && cur.n < L; i++) { cur.segT[cur.n] = t + i * 0.06; cur.n++; W.counts.segments++; }
      cur.el = c.contour; cur.jag = Math.max(cur.jag, c.dist); cur.yaw = -0.6 + st5(c.sweep) * 0.9; cur.life = ANC(c.decay, [2, 5, 14, 40, 1e9]);
      const m = st5(c.color); cur.c = m ? pickC(R, MATS[m]) : 3;
      if (cur.n >= L) { cur.doneT = t + add * 0.06; W.counts.built++; startPiece(W, nextTpl); }
    },
    bass(W, v, c) {
      const dir = c.color > 0.5 ? -1 : 1;
      spinV += dir * (0.8 + 2 * v); spinK = ANC(c.contour, [2.4, 1.6, 1, 0.6, 0.3]) * ANC(c.decay, [3, 1.8, 1, 0.55, 0.3]);
      tiltT = dir * c.shape * 0.45; camAmpT = c.sweep; wob = Math.max(wob, c.dist); cK = ANC(c.decay, [1.2, 0.5, 0.15, 0.05, 0.01]);
    },
    chord(W, v, c) {
      layout = st5(c.color); holdT = W.t; holdLife = ANC(c.decay, [0.8, 2, 6, 16, 1e9]); W.counts.layouts++;
      restT = W.t; restDur = ANC(c.decay, [0.15, 0.35, 0.7, 1.2, 2]);   // as tiras se esticam de novo (DECAY: estalo → devagar)
      sMulT = [1, 1.45, 0.7, 1.2, 0.85][st5(c.shape)]; rotV += c.sweep * 2 * (R() < 0.5 ? -1 : 1); if (c.sweep > 0.8) invT = 1 - invT;
      art = Math.max(art, c.contour); artK = ANC(c.decay, [3, 1.8, 1.1, 0.5, 0.2]); skew = Math.max(skew, c.dist);
    },
    snare(W, v, c) {
      const t = W.t, dir = st5(c.sweep), force = 0.7 + c.contour * 1.6, back = ANC(c.decay, [0.5, 1, 2, 4, 8]), n = 1 + Math.round(c.shape * 3);
      let k = 0;
      for (const q of CN) {
        if (!q.on || k >= n || q.n < 3) continue;
        q.tearT = t; q.back = back; k++; W.counts.torn++; placeOf(q, POS);
        W.shards(POS[0], POS[1] + 0.8, POS[2], q.c, 6 + Math.round(4 * v), dir, force, q.s1 > 0 ? 1 : -1, 1, 0.16);
        if (c.dist > 0.05) q.jag = Math.max(q.jag, c.dist);
      }
    },
    hatFrom() { const q = cur && cur.n ? cur : CN.find((x) => x.on); if (!q) return { x: 0, y: 1, z: camS + 2 }; placeOf(q, POS); return { x: POS[0], y: POS[1] + 1.2, z: POS[2], c: q.c }; },
    percAt: () => ({ x: (R() - 0.5) * 6, y: 0, z: camS + R() * 8, dir: R() < 0.5 ? -1 : 1, vz: (R() - 0.5) * 0.4 }),
    axis: () => ({ x: 0, y: 1 }),
    update(W, dt, t) {
      spinV *= Math.exp(-dt * spinK); spinA += (0.15 + spinV) * dt * W.speed; tilt += (tiltT - tilt) * ex(1.2, dt); tiltT *= Math.exp(-dt * cK);
      camAmp += (camAmpT - camAmp) * ex(0.8, dt); camAmpT *= Math.exp(-dt * cK); wob *= Math.exp(-dt * 0.5);
      sMul += (sMulT - sMul) * ex(2, dt); inv += (invT - inv) * ex(1.5, dt); art *= Math.exp(-dt * artK); skew *= Math.exp(-dt * 0.15); rotV *= Math.exp(-dt * 0.5); rot += rotV * dt;
      if (holdLife < 1e8 && t - holdT > holdLife) { holdLife = 1e9; sMulT = 1; layout = 0; }
      if (cur) camS += ((layout === 0 ? -cur.slot * SP : layout === 2 ? -cur.slot * SP * 0.5 : layout === 3 ? -Math.floor(cur.slot / 3) * 3 : layout === 4 ? -Math.floor(cur.slot / 2) * SP * 0.6 : camS) - camS) * ex(3, dt);
      for (const q of CN) {
        if (!q.on) continue;
        if (q !== cur && q.slot < (cur ? cur.slot : 0) - 7) { q.on = false; continue; }
        if (q.doneT > 0 && q.dieT < 0 && t - q.doneT > q.life) q.dieT = t;
        if (q.dieT > 0 && t - q.dieT > 0.8) q.on = false;
      }
    },
    camera(W, C) {
      const T = W.T, vis = W.vis, a = -0.7 + Math.sin(T * 0.12) * (0.2 + camAmp * 0.9), r = 4.4 - vis.scale * 1.2;
      lookAt(C, Math.sin(a) * r, 1.6 + camAmp * 1.5 * Math.sin(T * 0.15), camS - Math.cos(a) * r, 0, 0.75, camS + 1);
      C.f = Math.min(W.S.W, W.S.H) * 0.95; C.bend = 0;
    },
    background(W) {
      const ctx = W.S.ctx, bi = NAMES.indexOf(W.bg), fi = W.col(NAMES.indexOf(W.fg));
      ctx.fillStyle = HEX[W.bg]; ctx.fillRect(0, 0, W.S.W, W.S.H);
      W.floor(0, TONE[bi][W.bg === 'black' ? 0 : 1], 0, camS);
      W.line(0, 0.003, camS - 4, 0, 0.003, camS + 60, 0.05, TONE[fi][1]);
    },
    items(W) { for (const q of CN) if (q.on) { placeOf(q, POS); const d = W.depth(POS[0], POS[1] + 0.6, POS[2]); if (d > 1.6) W.push(d, 1, q); } },   // (a que passa rente à câmera some)
    draw(W, it) {
      const q = it.o, t = W.t, vis = W.vis, T = TPL[q.tpl], ctx = W.S.ctx;
      placeOf(q, POS);
      let k = q.dieT > 0 ? Math.max(0, 1 - (t - q.dieT) / 0.8) : 1;
      if (k < 0.02) return;
      const s = q.sc * sMul * k * 1.55 * (1 + vis.scale * 0.2), yaw = q.yaw + spinA * (q === cur ? 0.3 : 1) + rot, cy = Math.cos(yaw), sy = Math.sin(yaw), lean = tilt + skew * 0.3 * q.s1 + vis.geom * 0.25;
      const ox = POS[0], oy = POS[1], oz = POS[2];
      // o pedestal
      W.box(ox, oy - 0.05, oz, 1.3, 0.05, 0.9, 0, 0, 0, NAMES.indexOf(W.bg) === 3 ? 10 : W.col(11));
      const pt = (i, out) => {
        const p = T.p[i], jg = (q.jag + (q.tearT > 0 && t - q.tearT < q.back ? 0.3 : 0)) * (hash(i, q.slot) - 0.5) * 0.5;
        let x = p[0] * (1 + art * (i % 2 ? 0.8 : -0.4)), y = p[1], z = p[2] + jg;
        if (inv > 0.001) y = y + (1.3 - 2 * y) * inv;
        x += lean * y * 0.5 + (wob > 0.01 ? Math.sin(t * 19 + i) * wob * 0.03 : 0);
        out[0] = ox + (x * cy + z * sy) * s; out[1] = oy + 0.02 + y * s; out[2] = oz + (-x * sy + z * cy) * s; return out;
      };
      const A = [0, 0, 0], B = [0, 0, 0], C2 = [0, 0, 0], D = [0, 0, 0];
      // as tiras (só com o quadro fechado; na caixa, se soltam e voltam)
      const done = q.n >= T.p.length - 1, torn = q.tearT > 0 && t - q.tearT < q.back;
      if (done && !torn) for (const st of T.s) {
        if (Math.max(...st) > q.n) continue;
        const s0 = Math.max(q.doneT, restT), ap = s0 > 0 ? clamp((t - s0) / (s0 === restT ? restDur : 0.4), 0, 1) : 1, e = q.el > 0.05 ? elastic(ap, q.el) : easeOut(ap);
        pt(st[0], A); pt(st[1], B); pt(st[2], C2); pt(st[3], D);
        PX[0] = A[0]; PY[0] = A[1]; PZ[0] = A[2]; PX[1] = B[0]; PY[1] = B[1]; PZ[1] = B[2];
        PX[2] = B[0] + (C2[0] - B[0]) * e; PY[2] = B[1] + (C2[1] - B[1]) * e; PZ[2] = B[2] + (C2[2] - B[2]) * e; PX[3] = A[0] + (D[0] - A[0]) * e; PY[3] = A[1] + (D[1] - A[1]) * e; PZ[3] = A[2] + (D[2] - A[2]) * e;
        W.poly(PX, PY, PZ, 4, HEX[NAMES[W.col(q.c)]]);
      }
      // o tubo contínuo: cada trecho entra esticando (com mola, CONTOUR)
      const tube = HEX[NAMES[W.col(3)]];   // o aço: preto (no fundo preto, a cor que aparece)
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      // os trechos prontos num traço só (rápido); os que ainda esticam, um por um
      let i = 0;
      const P0 = [0, 0, 0], PC = [0, 0, 0];
      if (W.proj(ox, oy + 0.6 * s, oz, PC)) {
        ctx.beginPath(); let pen = false;
        for (; i < q.n && t - q.segT[i] >= 0.22 * (q.el > 0.05 ? 1.6 : 1); i++) {
          if (!pen) { pt(i, A); if (W.proj(A[0], A[1], A[2], P0)) { ctx.moveTo(P0[0], P0[1]); pen = true; } }
          pt(i + 1, B); if (W.proj(B[0], B[1], B[2], P0)) { if (pen) ctx.lineTo(P0[0], P0[1]); else { ctx.moveTo(P0[0], P0[1]); pen = true; } } else pen = false;
        }
        ctx.strokeStyle = tube; ctx.lineWidth = Math.max(1, 0.06 * s * PC[2]); ctx.stroke();
      }
      for (; i < q.n; i++) {
        const a = clamp((t - q.segT[i]) / 0.22, 0, 1); if (a <= 0) break;
        const e = q.el > 0.05 ? elastic(a, q.el) : easeOut(a);
        pt(i, A); pt(i + 1, B);
        W.line(A[0], A[1], A[2], A[0] + (B[0] - A[0]) * e, A[1] + (B[1] - A[1]) * e, A[2] + (B[2] - A[2]) * e, 0.06 * s, tube);
      }
      ctx.lineCap = 'butt';
    },
    state(W) { const on = CN.filter((q) => q.on); return { onShow: on.length, current: cur ? { tpl: cur.tpl, n: cur.n, of: TPL[cur.tpl].p.length - 1 } : null, nextTpl, layout, sMul: +sMul.toFixed(2), inverted: inv > 0.5, spin: +spinV.toFixed(2), torn: on.filter((q) => q.tearT > 0 && W.t - q.tearT < q.back).length }; },
    count: () => CN.reduce((n, q) => n + (q.on ? q.n : 0), 0),
  };
  return bauhausScene(canvas, spec);
}

// =====================================================================================
// 15 — JARDIM (Paul Klee, Caderno de esboços pedagógicos, 1925): "uma linha ativa que sai pra
// passear". A linha anda pelo chão sem nunca recomeçar e, a cada nó, nasce alguma coisa: folha, seta,
// olho, casa, sol. Ramificação e transformação gradual.
// KICK um nó novo na linha e o que nasce dele. COLOR cor · SHAPE o que nasce (folha, seta, olho, casa,
//      sol) · SWEEP o passeio (reto, zigue-zague, espiral, onda, livre) · CONTOUR crescimento com mola ·
//      DISTORTION hastes tortas · DECAY quanto vive
// BASS o vento curva o jardim. COLOR pra que lado · SHAPE quanto curva · SWEEP trajetória da câmera ·
//      CONTOUR rígido → fluido · DISTORTION tremor · DECAY quanto dura
// CHORD polifonia: a linha vira várias vozes. COLOR (paralelas, leque, espelho, mosaico, círculos) ·
//      SHAPE escala · SWEEP as vozes se trançam · CONTOUR afastamento · DISTORTION tortas · DECAY
// SNARE os galhos se quebram (e brotam de novo)
// =====================================================================================
export function createKleeGarden(canvas) {
  const MAXP = 260, MAXS = 70;
  const PT = Array.from({ length: MAXP }, () => ({ x: 0, z: 0 })); let pn = 0;   // o caminho (anel)
  const SP = Array.from({ length: MAXS }, () => ({ on: false, x: 0, z: 0, nx: 0, nz: 0, kind: 0, c: 0, h: 1, t0: -9, el: 0, life: 1e9, born: 0, dieT: -9, crook: 0, s1: 0, brokeT: -9, back: 1 }));
  let side = 1;
  let hx = 0, hz = 0, ang = 0, angT = 0, walk = 0, step = 0, boost = 0, wind = 0, windV = 0, windK = 1, bend = 0.4, camAmp = 0, camAmpT = 0, wob = 0, cK = 0.15;
  let voices = 0, voicesT = 0, vMode = 0, vScale = 1, vScaleT = 1, braid = 0, sep = 0, skew = 0, holdT = -9, holdLife = 1e9, artK = 1;
  const pathAt = (back) => PT[((pn - 1 - back) % MAXP + MAXP) % MAXP];
  function push(x, z) { const p = PT[pn % MAXP]; p.x = x; p.z = z; pn++; }
  function sprout(W, kind, c, el, life, crook, x, z) {
    const s = SP.find((q) => !q.on) || SP.reduce((a, b) => (a.born < b.born ? a : b));
    // ramificação: o broto sai da linha por um galho, pra um lado e pro outro
    side = -side; const off = side * (0.7 + R() * 1.1);
    s.on = true; s.nx = x; s.nz = z; s.x = x + Math.cos(ang) * off; s.z = z - Math.sin(ang) * off + (R() - 0.5) * 0.6; s.kind = kind; s.c = c; s.h = 0.6 + R() * 1.1; s.t0 = W.t; s.el = el; s.life = life; s.born = W.t; s.dieT = -9; s.crook = crook; s.s1 = R() * 2 - 1; s.brokeT = -9; s.back = 1;
    return s;
  }
  // a voz j (polifonia): onde fica um ponto do caminho
  function voice(j, x, z, i, out) {
    if (!j) { out[0] = x; out[1] = z; return out; }
    const s = (j % 2 ? 1 : -1) * Math.ceil(j / 2) * 0.9 * vScale * (0.4 + sep), b = braid * Math.sin(i * 0.15 + j);
    if (vMode === 1) { out[0] = x + s * (1 + i * 0.02); out[1] = z; }
    else if (vMode === 2) { out[0] = 2 * hx - x + s * 0.2; out[1] = z; }
    else if (vMode === 3) { out[0] = x + s * 2 + b; out[1] = z + (j % 2 ? 1.5 : -1.5); }
    else if (vMode === 4) { const a = j * 1.3 + i * 0.03; out[0] = hx + (x - hx) * Math.cos(a) - (z - hz) * Math.sin(a); out[1] = hz + (x - hx) * Math.sin(a) + (z - hz) * Math.cos(a); }
    else { out[0] = x + s + b; out[1] = z; }
    return out;
  }
  const V = [0, 0];
  const spec = {
    env: [["cream", "black"], ["yellow", "black"], ["blue", "cream"], ["red", "cream"], ["black", "cream"], ["cream", "red"], ["black", "yellow"]], envLight: [0, 1, 5], envDark: [2, 3, 4, 6], maxFigs: 14,
    reset(W) {
      for (const s of SP) s.on = false;
      pn = 0; hx = 0; hz = 0; ang = 0; angT = 0; walk = 0; step = 0; boost = 0; wind = 0; windV = 0; windK = 1; bend = 0.4; camAmp = camAmpT = 0; wob = 0; cK = 0.15;
      voices = voicesT = 0; vMode = 0; vScale = vScaleT = 1; braid = 0; sep = 0; skew = 0; holdT = -9; holdLife = 1e9; artK = 1;
      Object.assign(W.counts, { nodes: 0, sprouts: 0, broken: 0, polyphony: 0 });
      for (let i = 0; i < 60; i++) { hz += 0.25; hx = Math.sin(i * 0.12) * 1.5; push(hx, hz); if (i % 9 === 4) { const s = sprout(W, (i / 9 | 0) % 5, [0, 1, 2, 3][(i / 9 | 0) % 4], 0, 1e9, 0, hx, hz); s.t0 = -9; } }
    },
    kick(W, v, c) {
      const m = st5(c.color), sw = st5(c.sweep);
      step = sw; walk = Math.max(walk, 0.6 + v * 0.6);
      if (sw === 1) angT = (angT > 0 ? -1 : 1) * 0.9; else if (sw === 2) angT += 0.9; else if (sw === 3) angT = Math.sin(W.t * 2) * 0.8; else if (sw === 4) angT = (R() - 0.5) * 2.4; else angT *= 0.5;
      sprout(W, st5(c.shape), m ? pickC(R, MATS[m]) : [0, 1, 2, 3, 0][(R() * 5) | 0], c.contour, ANC(c.decay, [1.5, 4, 12, 40, 1e9]), c.dist, hx, hz);
      W.counts.nodes++; W.counts.sprouts++; boost = Math.min(1.5, boost + 0.15 * v);
    },
    bass(W, v, c) {
      const dir = c.color > 0.5 ? -1 : 1;
      windV += dir * (0.8 + 1.6 * v); windK = ANC(c.contour, [2.4, 1.6, 1, 0.6, 0.3]) * ANC(c.decay, [3, 1.8, 1, 0.55, 0.3]);
      bend = 0.25 + c.shape * 1.1; camAmpT = c.sweep; wob = Math.max(wob, c.dist); cK = ANC(c.decay, [1.2, 0.5, 0.15, 0.05, 0.01]);
    },
    chord(W, v, c) {
      vMode = st5(c.color); voicesT = vMode === 2 ? 1 : 2 + Math.round(c.shape * 2); vScaleT = [1, 1.4, 0.7, 1.2, 0.9][st5(c.shape)];
      braid = c.sweep * 1.5; sep = c.contour; skew = Math.max(skew, c.dist); holdT = W.t; holdLife = ANC(c.decay, [0.8, 2, 6, 16, 1e9]); artK = ANC(c.decay, [3, 1.8, 1.1, 0.5, 0.2]);
      W.counts.polyphony++;
    },
    snare(W, v, c) {
      const t = W.t, list = SP.filter((s) => s.on && s.dieT < 0 && s.brokeT < 0 && s.z > hz - 18), n = Math.min(list.length, 1 + Math.round(c.shape * 5)), dir = st5(c.sweep), force = 0.7 + c.contour * 1.6, back = ANC(c.decay, [0.5, 1, 2, 4, 8]);
      for (let i = 0; i < n; i++) { const s = list.splice((R() * list.length) | 0, 1)[0]; s.brokeT = t; s.back = back; W.counts.broken++; W.shards(s.x, s.h, s.z, s.c, 5 + Math.round(3 * v), dir, force, s.s1 > 0 ? 1 : -1, 1, 0.15); }
      if (c.dist > 0.05) for (const s of SP) if (s.on) s.crook = Math.max(s.crook, c.dist * (0.5 + R() * 0.5));
    },
    hatFrom() { const l = SP.filter((s) => s.on && s.z > hz - 14); const s = l.length ? l[(R() * l.length) | 0] : null; return s ? { x: s.x, y: s.h, z: s.z, c: s.c } : { x: hx, y: 1, z: hz }; },
    percAt: () => ({ x: hx + (R() - 0.5) * 6, y: 0, z: hz - 4 + R() * 6, dir: R() < 0.5 ? -1 : 1, vz: (R() - 0.5) * 0.4 }),
    axis: () => ({ x: hx, y: 1 }),
    focus: () => ({ x: hx, y: 0.6, z: hz, r: 0.8 }),
    update(W, dt, t) {
      // a linha anda sempre (devagar) e o kick dá o impulso
      walk *= Math.exp(-dt * 2); boost *= Math.exp(-dt * 1.2);
      ang += (angT - ang) * ex(2.5, dt); if (step === 2) angT += dt * 0.4;
      const sp = (0.55 + walk * 2.2) * W.speed * (1 + boost);
      hx += Math.sin(ang) * sp * dt; hz += Math.cos(ang) * Math.max(0.35, sp) * dt;
      const lp = pathAt(0); if (!pn || Math.hypot(hx - lp.x, hz - lp.z) > 0.18) push(hx, hz);
      windV *= Math.exp(-dt * windK); wind += (windV * 0.4 - wind) * ex(1.5, dt);
      camAmp += (camAmpT - camAmp) * ex(0.8, dt); camAmpT *= Math.exp(-dt * cK); wob *= Math.exp(-dt * 0.5);
      voices += (voicesT - voices) * ex(2, dt); vScale += (vScaleT - vScale) * ex(2, dt); sep *= Math.exp(-dt * artK * 0.3); skew *= Math.exp(-dt * 0.15);
      if (holdLife < 1e8 && t - holdT > holdLife) { holdLife = 1e9; voicesT = 0; vScaleT = 1; }
      for (const s of SP) {
        if (!s.on) continue;
        if (s.z < hz - 30) { s.on = false; continue; }
        if (s.dieT < 0 && t - s.born > s.life) s.dieT = t;
        if (s.dieT > 0 && t - s.dieT > 0.6) s.on = false;
        if (s.brokeT > 0 && t - s.brokeT > s.back) { s.brokeT = -9; s.t0 = t; }
      }
      // o jardim nunca fica vazio: a linha brota sozinha de vez em quando
      if (R() < dt * 0.5) sprout(W, (R() * 5) | 0, [0, 1, 2, 3][(R() * 4) | 0], 0.2, 20, 0, hx, hz);
    },
    camera(W, C) {
      const T = W.T, vis = W.vis, a = Math.sin(T * 0.1) * (0.3 + camAmp * 1.1) + ang * 0.4, r = 6.8 - vis.scale * 1.5;
      lookAt(C, hx - Math.sin(a) * r, 5.6 + camAmp * 1.8 * Math.sin(T * 0.13), hz - 1.5 - Math.cos(a) * r, hx, 0.3, hz - 1);   // de cima: o jardim é um desenho no chão
      C.f = Math.min(W.S.W, W.S.H) * 0.9; C.bend = 0;
    },
    background(W) {
      const ctx = W.S.ctx, bi = NAMES.indexOf(W.bg), fi = W.col(NAMES.indexOf(W.fg));
      ctx.fillStyle = HEX[W.bg]; ctx.fillRect(0, 0, W.S.W, W.S.H);
      W.floor(0, TONE[bi][W.bg === 'black' ? 0 : 1], hx, hz);
      // os quadrados mágicos de Klee: campos de cor no chão, longe (fixos no mundo)
      for (let gz = Math.floor((hz - 6) / 5); gz < Math.floor((hz + 40) / 5); gz++) for (let gx = -3; gx <= 3; gx++) {
        const hsh = hash(gx, gz); if (hsh > 0.13) continue;
        const x0 = Math.floor(hx / 5) * 5 + gx * 5 + 1.2, z0 = gz * 5 + 1.2;
        W.quad(x0, 0.002, z0, x0 + 2.6, 0.002, z0, x0 + 2.6, 0.002, z0 + 2.6, x0, 0.002, z0 + 2.6, TONE[W.col([0, 1, 2, 11][(hsh * 60 | 0) % 4])][1]);
      }
      // a linha (e as vozes): um traço contínuo no chão, desenhado de uma vez por voz
      const nV = Math.round(voices), n = Math.min(pn, MAXP - 1), P = [0, 0, 0];
      ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = HEX[NAMES[fi]];
      if (W.proj(hx, 0, hz, P)) ctx.lineWidth = Math.max(2, 0.1 * P[2]);
      for (let j = 0; j <= nV; j++) {
        ctx.beginPath(); let pen = false;
        for (let i = n - 1; i >= 0; i -= 2) {
          const a = pathAt(i); if (a.z < hz - 26) continue;
          voice(j, a.x, a.z, i, V);
          if (!W.proj(V[0], 0.01, V[1], P)) { pen = false; continue; }
          if (pen) ctx.lineTo(P[0], P[1]); else { ctx.moveTo(P[0], P[1]); pen = true; }
        }
        ctx.stroke();
      }
      ctx.lineCap = 'butt';
    },
    items(W) {
      const nV = Math.round(voices);
      for (const s of SP) if (s.on) for (let j = 0; j <= nV; j++) { voice(j, s.x, s.z, 0, V); W.push(W.depth(V[0], s.h * 0.6, V[1]), 1, s, j); }
    },
    draw(W, it) {
      const s = it.o, t = W.t, vis = W.vis, ctx = W.S.ctx;
      if (s.brokeT > 0) return;
      let k = s.t0 > 0 ? elastic(clamp((t - s.t0) / 0.7, 0, 1), s.el) : 1;
      if (s.dieT > 0) k *= Math.max(0, 1 - (t - s.dieT) / 0.6);
      if (k < 0.02) return;
      voice(it.a, s.x, s.z, 0, V);
      const sc = (it.a ? vScale * 0.85 : 1) * (1 + vis.scale * 0.25), h = s.h * k * sc, x0 = V[0], z0 = V[1];
      const sway = wind * bend * (1 + s.s1 * 0.3) + (wob > 0.01 ? Math.sin(t * 17 + s.s1 * 9) * wob * 0.08 : 0) + (s.crook + skew * 0.5 + vis.geom * 0.3) * s.s1;
      const tx = x0 + sway * h * 0.6, ty = h, tz = z0 + sway * h * 0.15;
      const ci = W.col(s.c), col = HEX[NAMES[ci]], dark = TONE[3][0];
      // o galho no chão (da linha até o broto) e a haste (curva: dois trechos)
      ctx.lineCap = 'round';
      if (!it.a) W.line(s.nx, 0.012, s.nz, x0 + (s.nx - s.x) * (1 - k), 0.012, z0 + (s.nz - s.z) * (1 - k), 0.05, HEX[NAMES[W.col(NAMES.indexOf(W.fg))]]);
      W.line(x0, 0, z0, (x0 + tx) / 2 + sway * 0.1, ty * 0.5, (z0 + tz) / 2, 0.035 * sc, dark); W.line((x0 + tx) / 2 + sway * 0.1, ty * 0.5, (z0 + tz) / 2, tx, ty, tz, 0.03 * sc, dark);
      ctx.lineCap = 'butt';
      const P = [0, 0, 0]; if (!W.proj(tx, ty, tz, P)) return;
      const r = 0.26 * sc * k * P[2] * (1 + Math.abs(vis.magnet) * 0.3), a = sway * 0.8;
      ctx.fillStyle = col; ctx.beginPath();
      if (s.kind === 0) { ctx.ellipse(P[0], P[1] - r * 0.6, r * 0.55, r * 1.1, a, 0, TAU); ctx.fill(); }                                          // folha
      else if (s.kind === 1) { ctx.moveTo(P[0] + Math.sin(a) * r * 1.6, P[1] - Math.cos(a) * r * 1.6); ctx.lineTo(P[0] - r * 0.7, P[1] + r * 0.2); ctx.lineTo(P[0] + r * 0.7, P[1] + r * 0.2); ctx.closePath(); ctx.fill(); }   // seta
      else if (s.kind === 2) { ctx.ellipse(P[0], P[1], r * 1.2, r * 0.6, a, 0, TAU); ctx.fill(); ctx.fillStyle = dark; ctx.beginPath(); ctx.arc(P[0], P[1], r * 0.32, 0, TAU); ctx.fill(); }   // olho
      else if (s.kind === 3) { ctx.rect(P[0] - r * 0.7, P[1] - r * 0.7, r * 1.4, r * 1.2); ctx.fill(); ctx.fillStyle = dark; ctx.beginPath(); ctx.moveTo(P[0] - r * 0.85, P[1] - r * 0.7); ctx.lineTo(P[0], P[1] - r * 1.5); ctx.lineTo(P[0] + r * 0.85, P[1] - r * 0.7); ctx.closePath(); ctx.fill(); }   // casa
      else { ctx.arc(P[0], P[1] - r * 0.4, r * 0.9, 0, TAU); ctx.fill(); }                                                                       // sol
    },
    state() { const on = SP.filter((s) => s.on); return { sprouts: on.length, kinds: on.reduce((a, s) => { a[s.kind] = (a[s.kind] || 0) + 1; return a; }, {}), voices: +voices.toFixed(2), vMode, wind: +wind.toFixed(2), ang: +ang.toFixed(2), z: +hz.toFixed(1), broken: on.filter((s) => s.brokeT > 0).length }; },
    count: () => SP.reduce((n, s) => n + (s.on ? 1 : 0), 0) + Math.min(pn, MAXP),
  };
  return bauhausScene(canvas, spec);
}
