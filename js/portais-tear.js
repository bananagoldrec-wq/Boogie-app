/* SESSÕES 7 ↔ 8 — PORTAIS ↔ TEAR: um mundo só, que vai se transformando com a música.

   Voando pelos portais, o disco sólido lá no fim do túnel vira uma JANELA REDONDA pro tear: ela
   cresce devagar e depois acelera (o mergulho), até você atravessar e estar voando sobre o tecido.
   No tear, lá no ponto de fuga onde os fios somem, abre um PORTAL QUADRADO com o túnel dentro;
   ele cresce até você voltar pros portais. Os dois mundos continuam vivos e tocando juntos durante
   a passagem (cada um recebe os sons enquanto aparece na tela).

   Quem conduz (botões no rodapé, tecla T):
   - Auto: a estrutura da música — FRASE compassos nos portais, meia frase atravessando, FRASE
     compassos no tear, meia frase voltando… Com MIDI Clock conta os compassos do Cycles; sem clock,
     conta pelo andamento enquanto a música toca (parada, a história espera).
   - Portais / Tear: vai (atravessando) pro mundo escolhido e fica lá.
   Tudo na sessão 7. Quem manda é o computador: quando uma travessia começa (ou volta no meio do
   caminho), o app pede ao Cycles o pattern do mundo pra onde está indo (A07 ↔ o do Tear, escolhido
   no ⚙; Program Change) — opts.onDepart(lado de destino).

   Mesma API das outras cenas: hit, reset, destroy, state, setSpeed, setPerspective, setBpm, clock;
   e mais: setMode/getMode/nextMode ('auto' | 'portais' | 'tear'), setHold/getHold (compassos),
   toward(0 | 1). */
import { createPortalTunnel, createInfiniteLoom } from './bauhaus-infinito.js';

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const now = () => performance.now() / 1000;
const FM = () => (typeof window !== 'undefined' ? window.CyclesFM : null);
const dive = (k) => Math.pow(clamp(k, 0, 1), 2.2); // começa devagar e acelera: o mergulho no portal
const MODES = ['auto', 'portais', 'tear'];

export function createPortalLoom(canvasA, canvasB, opts = {}) {
  const A = createPortalTunnel(canvasA), B = createInfiniteLoom(canvasB);
  const stage = canvasA.parentElement;
  // a moldura da janela entre os mundos (um anel / um quadro sólido, por cima dos dois)
  const ring = document.createElement('div');
  ring.className = 'morph-ring'; ring.hidden = true; ring.setAttribute('aria-hidden', 'true');
  stage.appendChild(ring);

  let mode = MODES.includes(opts.mode) ? opts.mode : 'auto';
  let H = clamp(Math.round(opts.hold || 8), 2, 32), T = Math.max(2, H / 2), L = 2 * H + 2 * T;
  let m = opts.start ? 1 : 0, dir = 1, side = m >= 0.5 ? 1 : 0;
  let pos = side ? H + T : 0;            // onde a história está no ciclo (em compassos)
  let speed = 1, lastHitT = -9, lastClockT = -9, last = now(), raf = 0, alive = true, shown = '', prevM = m, going = side;
  const counts = { crossings: 0, toLoom: 0, toPortals: 0 };
  const win = { round: true, x: 0, y: 0, r: 0, bw: 0, color: '' };   // a janela de agora (px da tela)

  // posição no ciclo → quanto do tear aparece (m) e pra que lado vai a passagem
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
  function apply() {
    if (m <= 0.0005 || m >= 0.9995) {
      const onA = m <= 0.0005, key = onA ? 'A' : 'B';
      if (shown !== key) {
        canvasA.hidden = !onA; canvasB.hidden = onA;
        style(canvasA, '', ''); style(canvasB, '', ''); ring.hidden = true; shown = key;
      }
      return;
    }
    shown = 'AB';
    canvasA.hidden = false; canvasB.hidden = false;
    if (dir > 0) {
      // portais por fora; o tear aparece pela janela redonda que nasce do disco do fim do túnel
      const f = A.focus(), k = dive(m), W = f.W, Hh = f.H, R = Math.hypot(W, Hh) / 2 + 30;
      const r0 = Math.max(6, f.r * 0.9), r = r0 + (R - r0) * k, cx = f.x + (W / 2 - f.x) * k, cy = f.y + (Hh / 2 - f.y) * k;
      style(canvasA, 1, ''); style(canvasB, 2, `circle(${r.toFixed(1)}px at ${cx.toFixed(1)}px ${cy.toFixed(1)}px)`);
      const bw = clamp(r * 0.07, 3, 26);
      Object.assign(win, { round: true, x: cx, y: cy, r, bw, color: '#f1b70e' });
      Object.assign(ring.style, { left: (cx - r - bw).toFixed(1) + 'px', top: (cy - r - bw).toFixed(1) + 'px', width: (2 * (r + bw)).toFixed(1) + 'px', height: (2 * (r + bw)).toFixed(1) + 'px', borderWidth: bw.toFixed(1) + 'px', borderRadius: '50%', borderColor: '#f1b70e' });
    } else {
      // tear por fora; os portais aparecem por um portal quadrado que nasce no ponto de fuga do tecido
      const f = B.focus(), k = dive(1 - m), W = f.W, Hh = f.H, R = Math.max(W, Hh) / 2 + 30;
      const h0 = Math.max(6, f.r), h = h0 + (R - h0) * k, cx = f.x + (W / 2 - f.x) * k, cy = f.y + (Hh / 2 - f.y) * k;
      const x0 = (cx - h).toFixed(1), x1 = (cx + h).toFixed(1), y0 = (cy - h).toFixed(1), y1 = (cy + h).toFixed(1);
      style(canvasB, 1, ''); style(canvasA, 2, `polygon(${x0}px ${y0}px, ${x1}px ${y0}px, ${x1}px ${y1}px, ${x0}px ${y1}px)`);
      const bw = clamp(h * 0.08, 3, 26);
      Object.assign(win, { round: false, x: cx, y: cy, r: h, bw, color: '#d3262c' });
      Object.assign(ring.style, { left: (cx - h - bw).toFixed(1) + 'px', top: (cy - h - bw).toFixed(1) + 'px', width: (2 * (h + bw)).toFixed(1) + 'px', height: (2 * (h + bw)).toFixed(1) + 'px', borderWidth: bw.toFixed(1) + 'px', borderRadius: '0', borderColor: '#d3262c' });
    }
    ring.hidden = false;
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
      const target = mode === 'tear' ? 1 : 0, step = dt / (T * barDur);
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
    if (prevM < 0.9995 && m >= 0.9995) { counts.crossings++; counts.toLoom++; }
    if (prevM > 0.0005 && m <= 0.0005) { counts.crossings++; counts.toPortals++; }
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
    if (meta.kind === 'transport' && meta.state === 'start' && mode === 'auto' && (m <= 0.0005 || m >= 0.9995)) { pos = m >= 0.9995 ? H + T : 0; fromPos(); }
    else if (meta.kind === 'beat' && meta.inBar === 0 && mode === 'auto') { pos = Math.round(pos) % L; fromPos(); } // cabeça do compasso
  }
  function setMode(md) {
    if (!MODES.includes(md)) return mode;
    if (md === 'auto' && mode !== 'auto') toPos();
    mode = md;
    return mode;
  }
  // a aba da outra sessão: atravessa pra lá (no Auto, a história segue de lá)
  function toward(sd) {
    const target = sd ? 1 : 0;
    if (mode !== 'auto') { setMode(target ? 'tear' : 'portais'); return; }
    if (target === 1 && m < 0.9995) pos = H + m * T;
    else if (target === 0 && m > 0.0005) pos = 2 * H + T + (1 - m) * T;
    fromPos(); if (target === 1) dir = 1; else dir = -1;
  }
  const state = () => {
    const a = m < 0.9995 ? A.state() : null, b = m > 0.0005 ? B.state() : null, act = m < 0.5 ? a : b;
    return { ...act, morph: +m.toFixed(3), mode, side, pos: +pos.toFixed(2), hold: H, world: m <= 0.0005 ? 'portais' : m >= 0.9995 ? 'tear' : 'atravessando', ...counts,
      objects: (a ? a.objects : 0) + (b ? b.objects : 0) };
  };
  return {
    hit, clock, state, canvas: canvasA,
    reset: () => { A.reset(); B.reset(); },
    destroy: () => {
      alive = false; cancelAnimationFrame(raf);
      A.destroy(); B.destroy(); ring.remove();
      style(canvasA, '', ''); style(canvasB, '', '');
    },
    setSpeed: (x) => { if (Number.isFinite(+x)) speed = clamp(+x, 0.2, 3); },
    setPerspective: (x) => { A.setPerspective(x); B.setPerspective(x); },
    setBpm: (b) => { A.setBpm(b); B.setBpm(b); },
    setMode, getMode: () => mode, nextMode: () => setMode(MODES[(MODES.indexOf(mode) + 1) % MODES.length]),
    setHold, getHold: () => H, toward,
    // "Salvar imagem" no meio da travessia: os dois mundos, a janela e a moldura, como na tela
    snapshot: () => {
      if (shown !== 'AB') return null;
      const outer = dir > 0 ? canvasA : canvasB, inner = dir > 0 ? canvasB : canvasA;
      const out = document.createElement('canvas'); out.width = outer.width; out.height = outer.height;
      const g = out.getContext('2d'), k = outer.width / Math.max(1, outer.getBoundingClientRect().width);
      const shape = (rr) => { g.beginPath(); if (win.round) g.arc(win.x * k, win.y * k, rr * k, 0, 6.2832); else g.rect((win.x - rr) * k, (win.y - rr) * k, 2 * rr * k, 2 * rr * k); };
      g.drawImage(outer, 0, 0);
      g.save(); shape(win.r); g.clip(); g.drawImage(inner, 0, 0, inner.width, inner.height, 0, 0, out.width, out.height); g.restore();
      g.lineWidth = win.bw * k; g.strokeStyle = win.color; shape(win.r + win.bw / 2); g.stroke();
      g.lineWidth = 3 * k; g.strokeStyle = '#151515'; shape(win.r + win.bw + 1.5); g.stroke();
      return out;
    },
    worlds: { A, B },
  };
}
