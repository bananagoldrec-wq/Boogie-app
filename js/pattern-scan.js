/* PATTERN SCAN — Predictive Trigger Engine
   A fotografia fornece a partitura. O MIDI fornece a execução. O motor generativo fornece a interpretação.

   O app conhece de antemão em quais passos cada uma das 6 pistas toca (o mapa rítmico, por pattern: 16,
   32, 48 ou 64 passos). O MIDI Clock diz onde o sequenciador está, pelo horário exato de cada tick. Com
   isso o ataque de cada pista é previsto e o acontecimento visual é disparado um pouco ANTES (a
   compensação de latência), pra o impacto aparecer na tela junto com o som.
   A nota MIDI real CONFIRMA a previsão: se o visual já saiu, ela não dispara de novo (nada duplicado);
   se chegou antes da previsão, ela dispara na hora e a previsão é cancelada.
   Pra não haver ataque falso:
   - uma pista só é antecipada depois que o MIDI dela foi ouvido (som que entra na jam: o 1º ataque vem
     pelo MIDI, os seguintes já são previstos); pista calada há 2 voltas do pattern para de ser prevista;
   - um passo previsto que não veio (trig apagado, condição, mute) perde a confiança e deixa de ser
     antecipado, e a pista para de ser prevista até a próxima nota real dela (mute = no máximo 1 falso);
   - pista mutada (CC de mute) ou com CHANCE abaixo de 100% não é antecipada (o Cycles sorteia);
   - fora do clock (sem play, sem CLOCK OUT) nada é previsto: tudo segue pelo MIDI, como antes.
   O mapa se adapta na jam: um ataque que aparece fora do mapa em 2 voltas seguidas entra no mapa;
   o micro-tempo de cada passo (swing, nudge) é aprendido das notas reais.
   Só o MOMENTO do ataque é previsto: nota, força e knobs (pitch, color, shape, sweep, contour, decay,
   distortion, LFO) continuam vindo do motor FM, livres.                                              */
(function (root) {
  'use strict';
  const now = () => performance.now() / 1000;
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const KEY = 'cv-scan-v1';
  const LENS = [16, 32, 48, 64];
  const CONF_ON = 0.5;                                       // confiança mínima pra antecipar um passo
  const SRC = { foto: 1, midi: 2, manual: 3 };
  const PHOTO_V = 2;                                         // sobe quando chega foto nova: soma no mapa salvo
  // a partitura das fotos (pattern A06, 16 passos; passos de 1 a 16, como no Cycles)
  const all16 = Array.from({ length: 16 }, (_, i) => i + 1);
  const PHOTOS = {
    A06: { len: 16, tracks: [[1, 5, 9, 13], [5, 8, 10, 13], all16, [1, 3, 8, 10, 11, 15, 16], [1, 3, 4, 8, 11, 14, 15], [1, 4, 8, 14]], notes: { 5: { 14: 58 } } },
    // A16 (cartaz Banana Gold): mesma partitura da A06 até chegarem fotos dela
    A16: { len: 16, tracks: [[1, 5, 9, 13], [5, 8, 10, 13], all16, [1, 3, 8, 10, 11, 15, 16], [1, 3, 4, 8, 11, 14, 15], [1, 4, 8, 14]], notes: { 5: { 14: 58 } } },
  };

  // ---------- mapas ----------
  function newMap() { return { on: new Uint8Array(64), src: new Uint8Array(64), note: new Int16Array(64).fill(-1), conf: new Float32Array(64), off: new Float32Array(64), candCyc: new Int32Array(64).fill(-99), seenCyc: new Int32Array(64).fill(-99) }; }
  function patFromPhoto(name) {
    const ph = PHOTOS[name], P = { len: ph ? ph.len : 16, tr: Array.from({ length: 6 }, newMap) };
    if (ph) ph.tracks.forEach((steps, t) => { for (const s of steps) { P.tr[t].on[s - 1] = 1; P.tr[t].src[s - 1] = SRC.foto; P.tr[t].conf[s - 1] = 0.8; } });
    if (ph && ph.notes) for (const t in ph.notes) for (const s in ph.notes[t]) P.tr[+t].note[+s - 1] = ph.notes[t][s];
    return P;
  }
  const S = { on: true, comp: 30, cur: 'A06', pats: {} };
  function load() {
    try {
      const d = JSON.parse(localStorage.getItem(KEY) || 'null'); if (!d) return;
      if (typeof d.on === 'boolean') S.on = d.on;
      if (Number.isFinite(d.comp)) S.comp = clamp(d.comp, -50, 150);
      for (const name in d.pats || {}) {
        const q = d.pats[name], P = { len: LENS.includes(q.len) ? q.len : 16, tr: Array.from({ length: 6 }, newMap) };
        (q.t || []).forEach((list, t) => { for (const [s, src, note] of list) { if (s < 0 || s >= 64 || !P.tr[t]) continue; P.tr[t].on[s] = 1; P.tr[t].src[s] = src; P.tr[t].conf[s] = src === SRC.foto ? 0.8 : 1; if (note >= 0) P.tr[t].note[s] = note; } });
        S.pats[name] = P;
      }
      // foto nova (ex.: a do acorde): os passos dela entram no mapa salvo, sem apagar o aprendido e o corrigido
      if ((d.photoV || 1) < PHOTO_V) { for (const name in PHOTOS) if (S.pats[name]) { const ph = PHOTOS[name]; ph.tracks.forEach((steps, t) => { const M = S.pats[name].tr[t]; for (const st of steps) if (!M.on[st - 1]) { M.on[st - 1] = 1; M.src[st - 1] = SRC.foto; M.conf[st - 1] = 0.8; } }); } save(); }
    } catch (e) { /* sem mapa salvo */ }
  }
  let saveT = 0;
  function save() {
    clearTimeout(saveT);
    saveT = setTimeout(() => {
      const pats = {};
      for (const name in S.pats) { const P = S.pats[name]; pats[name] = { len: P.len, t: P.tr.map((M) => { const out = []; for (let s = 0; s < 64; s++) if (M.on[s]) out.push([s, M.src[s], M.note[s]]); return out; }) }; }
      try { localStorage.setItem(KEY, JSON.stringify({ on: S.on, comp: S.comp, photoV: PHOTO_V, pats })); } catch (e) { /* cheio */ }
    }, 300);
  }
  const pat = (name = S.cur) => S.pats[name] || (S.pats[name] = patFromPhoto(name));

  // ---------- o clock (horário de cada tick, como chegou ao computador) ----------
  // phase: em que tick (0–5) cai cada 1/16; locked: a posição no pattern é conhecida — pelo PLAY do Cycles, ou
  // (se ele já estava tocando quando o MIDI conectou) pela PARTITURA: as notas que chegam são encaixadas no mapa
  const C = { running: false, nRef: -1, tRef: 0, p16: 0, tickP: 0, lastTs: -9, ticks: -1, ts: [], planned: new Int32Array(6).fill(-1), patStart: 0, queued: null,
    phase: null, locked: false, lockBy: '', obs: [], lastNoteT: -9, missRun: 0, chk: [], chkK: 0, fixes: 0 };
  const clockOK = () => C.locked && C.phase != null && C.p16 > 0 && C.nRef >= 0 && now() - C.lastTs < 0.3 && (C.running || now() - C.lastNoteT < 2);
  const stepTime = (n) => C.tRef + (n - C.nRef) * C.p16;
  const posOf = (n, P = pat()) => ((((n - C.patStart) % P.len) + P.len) % P.len);
  const cycleOf = (n, P = pat()) => Math.floor((n - C.patStart) / P.len);
  function tick(ts, ticks) {
    C.lastTs = ts; C.ticks = ticks;
    C.ts.push(ts); if (C.ts.length > 49) C.ts.shift();
    if (C.ts.length >= 13) {   // o período do tick pelo ajuste de reta nos últimos 2 tempos (sem o tremor de cada um)
      const n = C.ts.length, mi = (n - 1) / 2; let mt = 0; for (const x of C.ts) mt += x; mt /= n;
      let num = 0, den = 0; C.ts.forEach((x, i) => { num += (i - mi) * (x - mt); den += (i - mi) * (i - mi); });
      const tp = num / den; if (tp > 0.004 && tp < 0.1) { C.tickP = tp; C.p16 = tp * 6; }
    }
    if (C.phase != null && ticks >= 0 && (((ticks - C.phase) % 6) + 6) % 6 === 0) {
      C.nRef = (ticks - C.phase) / 6; C.tRef = ts;
      if (C.locked && C.queued && posOf(C.nRef) === 0) { setPattern(C.queued, C.nRef); C.queued = null; }   // a troca pedida pelo computador entra na volta do pattern
      if (C.locked) plan();
    }
  }
  // o PLAY: o tick seguinte é o 1º passo do pattern
  function start() { cancelAll(); C.running = true; C.nRef = -1; C.ts = []; C.planned.fill(-1); C.patStart = 0; C.phase = 0; C.locked = true; C.lockBy = 'play'; C.obs = []; C.missRun = 0; C.chk = []; for (const R of RT) { R.alive = false; R.misses = 0; R.lastN = -9; } }
  // sem o PLAY: guarda onde (em ticks) as notas caíram e procura o encaixe delas na partitura
  function observe(tr, ts) {
    if (!(C.tickP > 0) || now() - C.lastTs > 0.3) return;
    C.obs.push({ tr, tp: C.ticks + (ts - C.lastTs) / C.tickP }); if (C.obs.length > 96) C.obs.shift();
    const P = pat(), O = C.obs; if (O.length < 10) return;
    const votes = [0, 0, 0, 0, 0, 0]; for (const o of O) votes[((Math.round(o.tp) % 6) + 6) % 6]++;
    let ph = 0; for (let k = 1; k < 6; k++) if (votes[k] > votes[ph]) ph = k;
    if (votes[ph] < O.length * 0.7) return;                   // as notas ainda não caem numa grade de 1/16
    const st = O.map((o) => ({ tr: o.tr, s: Math.round((o.tp - ph) / 6) })), has = P.tr.map((M) => M.on.slice(0, P.len).some(Boolean));
    if (st[st.length - 1].s - st[0].s < P.len - 1) return;    // ainda não deu uma volta do pattern
    let best = -1, bs = -1e9, second = -1e9, used = 0;
    for (const o of st) if (has[o.tr]) used++;
    if (used < 8) return;
    for (let ps = 0; ps < P.len; ps++) {
      let sc = 0; for (const o of st) if (has[o.tr]) sc += P.tr[o.tr].on[(((o.s - ps) % P.len) + P.len) % P.len] ? 1 : -1;
      if (sc > bs) { second = bs; bs = sc; best = ps; } else if (sc > second) second = sc;
    }
    if (bs < used * 0.8 || bs - second < 3) return;          // não encaixa (outro pattern?) ou encaixa em mais de um lugar
    const k = ((((C.ticks - ph) % 6) + 6) % 6);
    C.phase = ph; C.patStart = best; C.locked = true; C.lockBy = 'partitura'; C.obs = []; C.missRun = 0; C.chk = [];
    C.nRef = (C.ticks - ph - k) / 6; C.tRef = C.lastTs - k * C.tickP; C.planned.fill(-1);
    plan();
  }
  // a contagem dos passos está certa? as últimas notas contra a partitura, na posição atual e deslocadas
  function realign(P) {
    const sc = (o) => { let v = 0; for (const x of C.chk) v += P.tr[x.tr].on[(((x.n - C.patStart - o) % P.len) + P.len) % P.len]; return v / C.chk.length; };
    const cur = sc(0); if (cur >= 0.75) return false;
    let best = 0, bs = cur, second = 0;
    for (let o = 1; o < P.len; o++) { const v = sc(o); if (v > bs) { second = bs; bs = v; best = o; } else if (v > second) second = v; }
    if (!best || bs < 0.85 || bs - Math.max(second, cur) < 0.2) return false;
    C.patStart += best; C.fixes++; C.chk = []; cancelAll(); plan();   // corrigida: o pattern estava deslocado
    return true;
  }
  function posAt(ts, tr) {
    if (clockOK()) { const n = Math.round(C.nRef + (ts - C.tRef) / C.p16); return posOf(n); }
    return Number.isInteger(tr) ? posByGaps(tr) : -1;
  }
  // SEM MIDI Clock: uma volta inteira de notas da pista (tantas quanto ela tem no mapa) tem intervalos que só
  // encaixam num ponto do mapa — ex.: o acorde (1, 4, 8, 14) tem intervalos 3, 4, 6, 3: a nota que vem depois
  // do intervalo de 6 é o trig 14. Pista simétrica (kick 1-5-9-13) não diz onde está: fica sem passo.
  function posByGaps(tr) {
    const P = pat(), M = P.tr[tr], S = []; for (let s = 0; s < P.len; s++) if (M.on[s]) S.push(s);
    const k = S.length, O = RT[tr].on; if (k < 2 || O.length < k + 1) return -1;
    const og = []; for (let j = O.length - k; j < O.length; j++) og.push(O[j] - O[j - 1]);
    const d = og.reduce((a, b) => a + b, 0) / P.len; if (!(d > 0.02 && d < 1)) return -1;   // o 1/16 (uma volta = o pattern inteiro)
    let found = -1;
    for (let r = 0; r < k; r++) {
      let ok = true;
      for (let j = 0; j < k && ok; j++) { const a = S[(r + j) % k], b = S[(r + j + 1) % k], g = ((b - a + P.len - 1) % P.len) + 1; if (Math.abs(og[j] / d - g) > 0.4) ok = false; }
      if (ok) { const pos = S[r % k]; if (found >= 0 && found !== pos) return -1; found = pos; }
    }
    return found;
  }
  function stop() { C.running = false; cancelAll(); if (C.lockBy === 'partitura') C.locked = false; }
  function cont() { C.running = true; }

  // ---------- previsão ----------
  const RT = Array.from({ length: 6 }, () => ({ alive: false, lastReal: -9, misses: 0, lastN: -9, lastNote: 60, lastVel: 100, flashT: -9, flashPos: -1, flashKind: '', on: [] }));
  const ST = Array.from({ length: 6 }, () => ({ pred: 0, conf: 0, early: 0, miss: 0, free: 0, err: [] }));
  const preds = new Map();   // "pista:passo" → previsão
  let onFire = null, onMiss = null;
  function allowed(tr) {
    if (!S.on || !clockOK()) return false;
    const R = RT[tr], P = pat();
    if (!R.alive || now() - R.lastReal > 2 * P.len * C.p16 + 0.3) return false;
    const fm = root.CyclesFM, T = fm && fm.tracks && fm.tracks[tr];
    if (T && T.raw && T.raw.mute) return false;
    if (fm && fm.params) { const p = fm.params(tr); if (p && p.chance < 0.99) return false; }
    return true;
  }
  function plan() {
    if (!clockOK() || !S.on) return;
    const P = pat(), t = now(), comp = S.comp / 1000, horizon = t + Math.max(0, comp) + 1.6 * C.p16;
    for (let tr = 0; tr < 6; tr++) {
      if (!allowed(tr)) continue;
      const M = P.tr[tr];
      for (let n = Math.max(C.planned[tr] + 1, C.nRef + 1); stepTime(n) - Math.max(0, comp) <= horizon && n < C.nRef + 64; n++) {
        C.planned[tr] = n;
        const pos = posOf(n, P);
        if (!M.on[pos] || M.conf[pos] < CONF_ON) continue;
        const tMus = stepTime(n) + clamp(M.off[pos], -0.45 * C.p16 * 1000, 0.45 * C.p16 * 1000) / 1000, fireAt = tMus - comp, key = tr + ':' + n;
        if (preds.has(key)) continue;
        const pr = { tr, n, pos, tMus, fireAt, fired: false, done: false, timer: 0, missT: 0 };
        pr.timer = setTimeout(() => fire(pr), Math.max(0, (fireAt - now()) * 1000));
        preds.set(key, pr);
      }
    }
  }
  function fire(pr) {
    if (pr.done || pr.fired) return;
    if (!allowed(pr.tr)) { pr.done = true; preds.delete(pr.tr + ':' + pr.n); return; }
    const M = pat().tr[pr.tr], R = RT[pr.tr];
    pr.fired = true; ST[pr.tr].pred++;
    R.flashT = now(); R.flashPos = pr.pos; R.flashKind = 'previsto';
    const note = M.note[pr.pos] >= 0 ? M.note[pr.pos] : R.lastNote;
    if (onFire) onFire(pr.tr, note, R.lastVel, pr.pos, pr.tMus);   // (o tempo musical do trig, não a hora em que o visual sai)
    // o MIDI real tem até ~meio passo pra confirmar; se não vier, foi um ataque falso
    const W = Math.max(0.06, 0.45 * C.p16);
    pr.missT = setTimeout(() => missed(pr), Math.max(0, (pr.tMus + W - now()) * 1000));
  }
  function missed(pr) {
    if (pr.done) return;
    pr.done = true; preds.delete(pr.tr + ':' + pr.n);
    const P = pat(), M = P.tr[pr.tr], R = RT[pr.tr];
    ST[pr.tr].miss++;
    M.conf[pr.pos] *= 0.25;                                  // não veio: para de antecipar esse passo
    if (M.src[pr.pos] === SRC.midi && M.conf[pr.pos] < 0.05) { M.on[pr.pos] = 0; M.src[pr.pos] = 0; save(); }   // o que só o MIDI tinha ensinado e sumiu sai do mapa
    R.misses++; R.alive = false;                             // faltou: a pista só volta a ser prevista quando o MIDI dela voltar (mute = no máximo 1 falso)
    if (++C.missRun >= 4 && C.lockBy === 'partitura') { C.locked = false; C.lockBy = ''; C.obs = []; C.chk = []; cancelAll(); }   // a posição achada pela partitura não bate mais: procura de novo
    if (onMiss) onMiss(pr.tr);
  }
  // a cada quadro (antes da cena desenhar): o que cai neste quadro sai nele — o timer do navegador atrasa
  // quando a tela está ocupada; o quadro é o que a gente vê
  function pump() {
    if (preds.size) { const t = now() + 0.006; for (const pr of preds.values()) if (!pr.done && !pr.fired && pr.fireAt <= t) { clearTimeout(pr.timer); fire(pr); } }
    requestAnimationFrame(pump);
  }
  if (typeof requestAnimationFrame === 'function') requestAnimationFrame(pump);
  function cancelAll() { for (const pr of preds.values()) { clearTimeout(pr.timer); clearTimeout(pr.missT); pr.done = true; } preds.clear(); C.planned.fill(-1); }

  // ---------- a nota real (o MIDI confirma ou ensina) ----------
  // devolve 'consumido' (o visual já saiu pela previsão: não dispara de novo) ou 'livre' (dispara agora)
  function note(tr, ts, nt, vel) {
    const R = RT[tr]; if (!R) return 'livre';
    if (!R.on.length || ts - R.on[R.on.length - 1] > 0.03) { R.on.push(ts); if (R.on.length > 70) R.on.shift(); }   // as notas da pista (pros intervalos, sem clock)
    R.lastReal = now(); R.misses = 0; R.lastNote = nt; R.lastVel = vel;
    const wasAlive = R.alive; R.alive = true; C.lastNoteT = now();
    if (!C.locked) { observe(tr, ts); if (!C.locked) return 'livre'; }
    if (!clockOK()) return 'livre';
    const P = pat(), M = P.tr[tr], n = Math.round(C.nRef + (ts - C.tRef) / C.p16), pos = posOf(n, P), cyc = cycleOf(n, P);
    R.flashT = now(); R.flashPos = pos;
    { const cnt = M.on.slice(0, P.len).reduce((a, b) => a + b, 0);
      if (cnt > 0 && cnt < P.len && R.lastN !== n) { C.chk.push({ tr, n }); if (C.chk.length > 32) C.chk.shift(); if (++C.chkK % 8 === 0 && C.chk.length >= 16 && realign(P)) return 'livre'; } }
    if (R.lastN === n) { R.flashKind = 'livre'; return 'livre'; }   // 2ª nota no mesmo passo (retrig): passa direto
    R.lastN = n;
    M.note[pos] = nt;
    const errGrid = (ts - stepTime(n)) * 1000, key = tr + ':' + n, pr = preds.get(key);
    if (pr && !pr.done) {
      clearTimeout(pr.timer); clearTimeout(pr.missT); pr.done = true; preds.delete(key);
      const e = (ts - pr.tMus) * 1000, A = ST[tr].err; A.push(e); if (A.length > 64) A.shift();
      M.off[pos] = M.off[pos] * 0.7 + errGrid * 0.3;           // o micro-tempo do passo (swing, nudge)
      M.conf[pos] = 1; M.seenCyc[pos] = cyc;
      C.missRun = 0;
      if (pr.fired) { ST[tr].conf++; R.flashKind = 'confirmado'; return 'consumido'; }
      ST[tr].early++; R.flashKind = 'livre'; return 'livre';  // chegou antes da previsão: dispara agora
    }
    ST[tr].free++; R.flashKind = 'livre';
    if (M.on[pos]) { M.conf[pos] = 1; M.seenCyc[pos] = cyc; M.off[pos] = M.off[pos] * 0.5 + errGrid * 0.5; }
    else if (M.candCyc[pos] === cyc - 1) { M.on[pos] = 1; M.src[pos] = SRC.midi; M.conf[pos] = 1; M.seenCyc[pos] = cyc; M.off[pos] = errGrid; save(); }   // 2 voltas seguidas: entra no mapa
    else M.candCyc[pos] = cyc;
    if (!wasAlive) plan();                                   // a pista entrou: já prevê o próximo
    return 'livre';
  }

  // ---------- pattern ----------
  function setPattern(name, atStep) {
    if (!name) return;
    const oldLen = pat().len;
    if (name !== S.cur) { cancelAll(); S.cur = name; }
    if (Number.isFinite(atStep)) C.patStart = atStep;
    else if (pat().len !== oldLen) C.patStart = clockOK() ? Math.round(C.nRef + (now() - C.tRef) / C.p16) : 0;   // do mesmo tamanho: a troca cai na volta, a posição segue
    plan();
  }
  function queuePattern(name) { if (!clockOK()) setPattern(name); else C.queued = name; }   // pedido pelo computador: entra na volta do pattern

  // ---------- painel (⚙ → Pattern Scan) ----------
  let page = 0;
  const $ = (id) => document.getElementById(id);
  const tname = (tr) => { const fm = root.CyclesFM; return fm && fm.tracks && fm.tracks[tr] ? fm.MACHINES[fm.tracks[tr].raw.machine] : ['KICK', 'SNARE', 'METAL', 'PERC', 'TONE', 'CHORD'][tr]; };
  function ui() {
    const sel = $('scan-pat'); if (!sel) return;
    if (!sel.options.length) for (const b of 'ABCDEF') for (let i = 1; i <= 16; i++) { const o = document.createElement('option'); o.value = o.textContent = b + String(i).padStart(2, '0'); sel.appendChild(o); }
    sel.value = S.cur;
    $('scan-on').checked = S.on; $('scan-comp').value = S.comp; $('scan-comp-v').textContent = S.comp + ' ms';
    $('scan-len').value = String(pat().len);
    const pages = pat().len / 16, ps = $('scan-page'); if (page >= pages) page = 0;
    ps.innerHTML = Array.from({ length: pages }, (_, i) => `<option value="${i}">${i + 1}:${pages}</option>`).join(''); ps.value = String(page); ps.disabled = pages < 2;
    const g = $('scan-grid'); g.innerHTML = '';
    for (let tr = 0; tr < 6; tr++) {
      const row = document.createElement('div'); row.className = 'scan-row';
      row.innerHTML = `<b>T${tr + 1}</b><small>${tname(tr)}</small>` + Array.from({ length: 16 }, (_, k) => `<button type="button" data-tr="${tr}" data-s="${page * 16 + k}">${page * 16 + k + 1}</button>`).join('');
      g.appendChild(row);
    }
    refresh();
  }
  function refresh() {
    const g = $('scan-grid'); if (!g || !g.firstChild) return;
    const P = pat(), t = now();
    g.querySelectorAll('button').forEach((b) => {
      const tr = +b.dataset.tr, s = +b.dataset.s, M = P.tr[tr], R = RT[tr];
      b.className = (M.on[s] ? 'on src' + M.src[s] + (M.conf[s] < CONF_ON ? ' weak' : '') : '') + (R.flashPos === s && t - R.flashT < 0.15 ? ' hit ' + R.flashKind : '');
    });
    const fm = root.CyclesFM, bpm = C.p16 ? 15 / C.p16 : 0;
    const where = (C.locked ? (C.lockBy === 'play' ? 'posição pelo PLAY' : 'posição pela partitura (sem o PLAY)') : C.tickP > 0 ? 'procurando a posição pela partitura…' : '') + (C.fixes ? ` · contagem corrigida ${C.fixes}×` : '');
    const hdr = `SCAN · ${S.cur} · ${P.len} passos · ${clockOK() ? bpm.toFixed(1) + ' BPM pelo clock · ' + where : C.tickP > 0 && now() - C.lastTs < 0.3 ? 'clock chegando · ' + where : 'sem MIDI Clock — no Cycles: [SETTINGS] → MIDI → SYNC → CLK OUT = ON (sem ele nada é antecipado; o trig 14 sai pelo ritmo do acorde)'} · compensação ${S.comp} ms · ${S.on ? 'antecipando' : 'desligado (só MIDI)'}`;
    const f1 = (x, p) => (Number.isFinite(x) ? (p && x >= 0 ? '+' : '') + x.toFixed(1) : '—');
    const avg = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : NaN), sd = (a) => { if (a.length < 2) return NaN; const m = avg(a); return Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / (a.length - 1)); };
    const rows = ST.map((A, tr) => `T${tr + 1} ${tname(tr).padEnd(6)} ${String(A.pred).padStart(8)} ${String(A.conf).padStart(11)} ${String(A.miss).padStart(7)} ${String(A.early + A.free).padStart(10)}   ${f1(avg(A.err), true).padStart(6)} ±${f1(sd(A.err)).padStart(4)}   ${allowed(tr) ? 'prevendo' : RT[tr].alive ? '—' : 'esperando o MIDI'}`);
    const el = $('scan-stats'); if (el) el.textContent = hdr + '\npista        previstos confirmados falsos  pelo MIDI   erro da previsão (ms)\n' + rows.join('\n');
    if (fm) { /* (os knobs seguem livres no motor) */ }
  }
  function bindUI() {
    const g = $('scan-grid'); if (!g || g.dataset.bound) return; g.dataset.bound = '1';
    g.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      const tr = +b.dataset.tr, s = +b.dataset.s, M = pat().tr[tr];
      if (M.on[s]) { M.on[s] = 0; M.src[s] = 0; M.conf[s] = 0; } else { M.on[s] = 1; M.src[s] = SRC.manual; M.conf[s] = 1; }
      save(); refresh();
    });
    $('scan-on').addEventListener('change', (e) => { S.on = e.target.checked; if (!S.on) cancelAll(); save(); refresh(); });
    $('scan-comp').addEventListener('input', (e) => { S.comp = clamp(+e.target.value, -50, 150); $('scan-comp-v').textContent = S.comp + ' ms'; cancelAll(); plan(); save(); });
    $('scan-pat').addEventListener('change', (e) => { setPattern(e.target.value); page = 0; ui(); });
    $('scan-len').addEventListener('change', (e) => { pat().len = +e.target.value; cancelAll(); save(); ui(); });
    $('scan-page').addEventListener('change', (e) => { page = +e.target.value; ui(); });
    $('scan-learn').addEventListener('click', () => {   // o mapa vira o que o MIDI mostrou nas últimas 2 voltas
      const P = pat(), n = clockOK() ? Math.round(C.nRef + (now() - C.tRef) / C.p16) : 0, cyc = cycleOf(n, P);
      for (const M of P.tr) for (let s = 0; s < 64; s++) { const seen = M.seenCyc[s] >= cyc - 2 || M.candCyc[s] >= cyc - 2; if (s < P.len && seen) { if (!M.on[s]) { M.on[s] = 1; M.src[s] = SRC.midi; } M.conf[s] = 1; } else if (M.on[s]) { M.on[s] = 0; M.src[s] = 0; } }
      save(); refresh();
    });
    $('scan-photo').addEventListener('click', () => { S.pats[S.cur] = patFromPhoto(S.cur); cancelAll(); save(); ui(); });
  }

  load();
  root.CyclesScan = {
    tick, start, stop, cont, note, setPattern, queuePattern, posAt,
    onFire: (fn) => { onFire = fn; }, onMiss: (fn) => { onMiss = fn; },
    ui: () => { bindUI(); ui(); }, refresh,
    state: () => ({ on: S.on, comp: S.comp, pattern: S.cur, len: pat().len, clock: clockOK(), lock: C.locked ? C.lockBy : 'procurando', fixes: C.fixes, bpm: C.p16 ? 15 / C.p16 : 0, patStart: C.patStart, pending: preds.size,
      tracks: ST.map((A, tr) => ({ pred: A.pred, conf: A.conf, miss: A.miss, early: A.early, free: A.free, err: A.err.slice(), alive: RT[tr].alive, prevendo: allowed(tr) })),
      map: pat().tr.map((M) => { const o = []; for (let s = 0; s < pat().len; s++) if (M.on[s]) o.push(s + 1); return o; }),
      weak: pat().tr.map((M) => { const o = []; for (let s = 0; s < pat().len; s++) if (M.on[s] && M.conf[s] < CONF_ON) o.push(s + 1); return o; }) }),
    resetStats: () => { for (const A of ST) { A.pred = A.conf = A.early = A.miss = A.free = 0; A.err = []; } },
    set: (o) => { if (typeof o.on === 'boolean') S.on = o.on; if (Number.isFinite(o.comp)) S.comp = clamp(o.comp, -50, 150); cancelAll(); save(); },
  };
})(typeof window !== 'undefined' ? window : globalThis);
