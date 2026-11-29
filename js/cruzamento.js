/* TRAVESSIA ENTRE DOIS MUNDOS — a base das sessões que juntam duas cenas num mundo só
   (1 Escada ↔ Luzes · 7 Portais ↔ Tear · 8 Modulador ↔ Ponto e Linha · 9 Triádico ↔ Blocos).

   Os dois mundos ficam vivos ao mesmo tempo, cada um no seu canvas. Num ponto do mundo A (o foco
   dele: o fim do túnel, o alto da escada…) abre uma JANELA com o mundo B dentro; ela cresce devagar
   e depois acelera (o mergulho) até você atravessar. Na volta, a janela abre no foco do mundo B,
   com o mundo A dentro. Cada sentido tem a forma e a cor da moldura dele: círculo, quadrado ou
   triângulo — as três formas da Bauhaus. Durante a passagem os dois mundos tocam juntos (cada um
   recebe os sons enquanto aparece).

   Quem conduz (botões no rodapé, tecla T):
   - Auto: a estrutura da música — FRASE compassos no mundo A, meia frase atravessando, FRASE no B,
     meia frase voltando… Com MIDI Clock conta os compassos do Cycles; sem clock, conta pelo
     andamento enquanto a música toca (parada, a história espera).
   - A / B (o nome de cada mundo): vai, atravessando, pro mundo escolhido e fica lá.
   Quando a história muda de rumo (começa a travessia, ou volta no meio do caminho), avisa
   opts.onDepart(lado de destino): o app pede ao Cycles o pattern daquele mundo.

   createCrossing(canvasA, canvasB, {
     makeA, makeB,                 // criam cada mundo no seu canvas (mesma API das cenas)
     names: ['portais', 'tear'],   // os modos: 'auto' e o nome de cada mundo
     win: [{ shape, color }, { shape, color }],  // janela A→B e janela B→A ('circle' | 'square' | 'triangle')
     start, mode, hold, onSide, onDepart })
   Mesma API das outras cenas: hit, reset, destroy, state, setSpeed, setPerspective, setBpm, clock;
   e mais: setMode/getMode/nextMode, setHold/getHold (compassos), toward(0 | 1), snapshot, names. */

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const now = () => performance.now() / 1000;
const FM = () => (typeof window !== 'undefined' ? window.CyclesFM : null);
const dive = (k) => Math.pow(clamp(k, 0, 1), 2.2); // começa devagar e acelera: o mergulho na janela
const f1 = (x) => x.toFixed(1);

// contorno de cada forma (centro, tamanho h = raio do círculo / meio lado do quadrado / raio do
// círculo inscrito no triângulo, que aponta pra cima)
function triPts(cx, cy, h) { const R = 2 * h; return [[cx, cy - R], [cx + R * 0.866, cy + R * 0.5], [cx - R * 0.866, cy + R * 0.5]]; }
function svgPath(shape, cx, cy, h) {
  if (shape === 'circle') return `M${f1(cx - h)},${f1(cy)}a${f1(h)},${f1(h)} 0 1,0 ${f1(2 * h)},0a${f1(h)},${f1(h)} 0 1,0 ${f1(-2 * h)},0Z`;
  if (shape === 'triangle') { const p = triPts(cx, cy, h); return `M${f1(p[0][0])},${f1(p[0][1])}L${f1(p[1][0])},${f1(p[1][1])}L${f1(p[2][0])},${f1(p[2][1])}Z`; }
  return `M${f1(cx - h)},${f1(cy - h)}H${f1(cx + h)}V${f1(cy + h)}H${f1(cx - h)}Z`;
}
function cssClip(shape, cx, cy, h) {
  if (shape === 'circle') return `circle(${f1(h)}px at ${f1(cx)}px ${f1(cy)}px)`;
  if (shape === 'triangle') { const p = triPts(cx, cy, h); return `polygon(${p.map((q) => `${f1(q[0])}px ${f1(q[1])}px`).join(', ')})`; }
  return `polygon(${f1(cx - h)}px ${f1(cy - h)}px, ${f1(cx + h)}px ${f1(cy - h)}px, ${f1(cx + h)}px ${f1(cy + h)}px, ${f1(cx - h)}px ${f1(cy + h)}px)`;
}
function drawShape(g, shape, cx, cy, h) {
  g.beginPath();
  if (shape === 'circle') g.arc(cx, cy, h, 0, 6.2832);
  else if (shape === 'triangle') { const p = triPts(cx, cy, h); g.moveTo(p[0][0], p[0][1]); g.lineTo(p[1][0], p[1][1]); g.lineTo(p[2][0], p[2][1]); g.closePath(); }
  else g.rect(cx - h, cy - h, 2 * h, 2 * h);
}

export function createCrossing(canvasA, canvasB, opts = {}) {
  const A = opts.makeA(canvasA), B = opts.makeB(canvasB);
  const NM = opts.names || ['a', 'b'], MODES = ['auto', NM[0], NM[1]];
  const WIN = opts.win || [{ shape: 'circle', color: '#d9ad32' }, { shape: 'square', color: '#b73528' }];
  const stage = canvasA.parentElement;
  // a moldura da janela: uma faixa na cor do sentido e um contorno preto por fora (por cima dos dois mundos)
  const band = (cls) => { const d = document.createElement('div'); d.className = 'morph-ring ' + cls; d.hidden = true; d.setAttribute('aria-hidden', 'true'); stage.appendChild(d); return d; };
  const ringC = band('morph-band'), ringK = band('morph-edge');

  let mode = MODES.includes(opts.mode) ? opts.mode : 'auto';
  let H = clamp(Math.round(opts.hold || 8), 2, 32), T = Math.max(2, H / 2), L = 2 * H + 2 * T;
  let m = opts.start ? 1 : 0, dir = 1, side = m >= 0.5 ? 1 : 0;
  let pos = side ? H + T : 0;            // onde a história está no ciclo (em compassos)
  let speed = 1, lastHitT = -9, lastClockT = -9, last = now(), raf = 0, alive = true, shown = '', prevM = m, going = side;
  const counts = { crossings: 0, toB: 0, toA: 0 };
  const win = { shape: 'circle', x: 0, y: 0, r: 0, bw: 0, color: '' };   // a janela de agora (px da tela)

  // posição no ciclo → quanto do mundo B aparece (m) e pra que lado vai a passagem
  function fromPos() {
    if (pos < H) { m = 0; }
    else if (pos < H + T) { m = (pos - H) / T; dir = 1; }
    else if (pos < 2 * H + T) { m = 1; }
    else { m = 1 - (pos - 2 * H - T) / T; dir = -1; }
  }
  // o ponto do ciclo que corresponde ao m de agora (pra trocar de modo sem salto)
  function toPos() {
    if (m <= 0.0005) pos = 0;
    else if (m >= 0.9995) pos = H + T;
    else pos = dir > 0 ? H + m * T : 2 * H + T + (1 - m) * T;
  }
  function setHold(h) {
    const v = clamp(Math.round(+h || 8), 2, 32);
    if (v === H) return;
    H = v; T = Math.max(2, H / 2); L = 2 * H + 2 * T; toPos();
  }

  // ---------- a janela entre os mundos (recorte do canvas de cima + moldura) ----------
  function style(el, z, clip) { el.style.zIndex = z; el.style.clipPath = clip; }
  const focusOf = (X, cv) => {
    if (X.focus) { const f = X.focus(); if (f && f.W > 1) return f; }
    const r = cv.getBoundingClientRect();
    return { x: r.width / 2, y: r.height / 2, r: 24, W: r.width, H: r.height };
  };
  function apply() {
    if (m <= 0.0005 || m >= 0.9995) {
      const onA = m <= 0.0005, key = onA ? 'A' : 'B';
      if (shown !== key) {
        canvasA.hidden = !onA; canvasB.hidden = onA;
        style(canvasA, '', ''); style(canvasB, '', ''); ringC.hidden = true; ringK.hidden = true; shown = key;
      }
      return;
    }
    shown = 'AB';
    canvasA.hidden = false; canvasB.hidden = false;
    // indo pro B: o mundo A por fora e o B pela janela que nasce no foco do A; voltando, o contrário
    const out = dir > 0 ? A : B, outC = dir > 0 ? canvasA : canvasB, inC = dir > 0 ? canvasB : canvasA, w = WIN[dir > 0 ? 0 : 1];
    const f = focusOf(out, outC), k = dive(dir > 0 ? m : 1 - m), Rf = Math.hypot(f.W, f.H) / 2 + 30;
    const h0 = Math.max(6, f.r * 0.9), h = h0 + (Rf - h0) * k, cx = f.x + (f.W / 2 - f.x) * k, cy = f.y + (f.H / 2 - f.y) * k;
    style(outC, 1, ''); style(inC, 2, cssClip(w.shape, cx, cy, h));
    const bw = clamp(h * 0.075, 3, 26);
    Object.assign(win, { shape: w.shape, x: cx, y: cy, r: h, bw, color: w.color });
    ringC.style.background = w.color;   // (h é o raio inscrito: somar bw afasta cada lado bw — faixa de largura igual)
    ringC.style.clipPath = `path(evenodd, '${svgPath(w.shape, cx, cy, h + bw)} ${svgPath(w.shape, cx, cy, h)}')`;
    ringK.style.clipPath = `path(evenodd, '${svgPath(w.shape, cx, cy, h + bw + 3)} ${svgPath(w.shape, cx, cy, h + bw)}')`;
    ringC.hidden = false; ringK.hidden = false;
  }

  // ---------- o tempo da história ----------
  function loop() {
    if (!alive) return;
    raf = requestAnimationFrame(loop);
    const t = now(), dt = Math.min(0.1, t - last);
    last = t;
    const barDur = 240 / ((FM() && FM().bpm()) || 120);
    if (mode === 'auto') {
      const playing = t - lastClockT < 2 || t - lastHitT < 4;   // parada, a história espera
      if (playing) { pos += dt / barDur; if (pos >= L) pos -= L; }
      fromPos();
    } else {
      const target = mode === NM[1] ? 1 : 0, step = dt / (T * barDur);
      if (m < target) { m = Math.min(target, m + step); dir = 1; } else if (m > target) { m = Math.max(target, m - step); dir = -1; }
    }
    // atravessando: o mundo de fora acelera rumo à janela (sensação de mergulho)
    const k = m > 0.0005 && m < 0.9995 ? dive(dir > 0 ? m : 1 - m) : 0;
    A.setSpeed(speed * (1 + (dir > 0 ? 2.5 * k : 0)));
    B.setSpeed(speed * (1 + (dir < 0 ? 1.5 * k : 0)));
    // pra onde a história está indo mudou (começou a travessia, ou voltou no meio do caminho): o computador
    // manda o Cycles trocar de pattern (ele entra no fim do pattern atual, enquanto a janela abre — a música
    // atravessa junto). No meio da travessia vale o sentido do movimento, não o arredondamento do compasso.
    const dest = m <= 0.0005 ? 0 : m >= 0.9995 ? 1 : dir > 0 ? 1 : 0;
    if (dest !== going) { going = dest; if (opts.onDepart) opts.onDepart(dest); }
    // (compara com o quadro anterior: a cabeça do compasso do clock também move a história)
    if (prevM < 0.9995 && m >= 0.9995) { counts.crossings++; counts.toB++; }
    if (prevM > 0.0005 && m <= 0.0005) { counts.crossings++; counts.toA++; }
    prevM = m;
    const s = m >= 0.5 ? 1 : 0;
    if (s !== side) { side = s; if (opts.onSide) opts.onSide(side); }
    apply();
  }
  raf = requestAnimationFrame(loop);
  apply();

  // ---------- API ----------
  function hit(type, v, ctx) {
    lastHitT = now();
    if (m < 0.9995) A.hit(type, v, ctx);   // cada mundo ouve enquanto aparece
    if (m > 0.0005) B.hit(type, v, ctx);
  }
  function clock(meta) {
    if (!meta) return;
    lastClockT = now();
    if (A.clock) A.clock(meta); if (B.clock) B.clock(meta);
    if (meta.kind === 'transport' && meta.state === 'start' && mode === 'auto' && (m <= 0.0005 || m >= 0.9995)) { pos = m >= 0.9995 ? H + T : 0; fromPos(); }
    else if (meta.kind === 'beat' && meta.inBar === 0 && mode === 'auto') { pos = Math.round(pos) % L; fromPos(); } // cabeça do compasso
  }
  function setMode(md) {
    if (!MODES.includes(md)) return mode;
    if (md === 'auto' && mode !== 'auto') toPos();
    mode = md;
    return mode;
  }
  // a aba / o pedido do outro mundo: atravessa pra lá (no Auto, a história segue de lá)
  function toward(sd) {
    const target = sd ? 1 : 0;
    if (mode !== 'auto') { setMode(NM[target]); return; }
    if (target === 1 && m < 0.9995) pos = H + m * T;
    else if (target === 0 && m > 0.0005) pos = 2 * H + T + (1 - m) * T;
    fromPos(); if (target === 1) dir = 1; else dir = -1;
  }
  const state = () => {
    const a = m < 0.9995 ? A.state() : null, b = m > 0.0005 ? B.state() : null, act = m < 0.5 ? a : b;
    return { ...act, morph: +m.toFixed(3), mode, side, pos: +pos.toFixed(2), hold: H, world: m <= 0.0005 ? NM[0] : m >= 0.9995 ? NM[1] : 'atravessando', ...counts,
      objects: (a ? a.objects : 0) + (b ? b.objects : 0) };
  };
  return {
    hit, clock, state, canvas: canvasA, names: NM,
    reset: () => { A.reset(); B.reset(); },
    destroy: () => {
      alive = false; cancelAnimationFrame(raf);
      A.destroy(); B.destroy(); ringC.remove(); ringK.remove();
      style(canvasA, '', ''); style(canvasB, '', ''); canvasB.hidden = true;
    },
    setSpeed: (x) => { if (Number.isFinite(+x)) speed = clamp(+x, 0.2, 3); },
    setPerspective: (x) => { A.setPerspective(x); B.setPerspective(x); },
    setBpm: (b) => { A.setBpm(b); B.setBpm(b); },
    pattern: (p) => { if (A.pattern) A.pattern(p); if (B.pattern) B.pattern(p); },
    setMode, getMode: () => mode, nextMode: () => setMode(MODES[(MODES.indexOf(mode) + 1) % MODES.length]),
    setHold, getHold: () => H, toward,
    // "Salvar imagem" no meio da travessia: os dois mundos, a janela e a moldura, como na tela
    snapshot: () => {
      if (shown !== 'AB') return null;
      const outer = dir > 0 ? canvasA : canvasB, inner = dir > 0 ? canvasB : canvasA;
      const o = document.createElement('canvas'); o.width = outer.width; o.height = outer.height;
      const g = o.getContext('2d'), k = outer.width / Math.max(1, outer.getBoundingClientRect().width);
      g.drawImage(outer, 0, 0);
      g.save(); drawShape(g, win.shape, win.x * k, win.y * k, win.r * k); g.clip(); g.drawImage(inner, 0, 0, inner.width, inner.height, 0, 0, o.width, o.height); g.restore();
      g.lineWidth = win.bw * k; g.strokeStyle = win.color; drawShape(g, win.shape, win.x * k, win.y * k, (win.r + win.bw / 2) * k); g.stroke();
      g.lineWidth = 3 * k; g.strokeStyle = '#151515'; drawShape(g, win.shape, win.x * k, win.y * k, (win.r + win.bw + 1.5) * k); g.stroke();
      return o;
    },
    worlds: { A, B },
  };
}
