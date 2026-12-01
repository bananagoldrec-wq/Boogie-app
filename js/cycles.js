/* Cycles Visual — transforma o MIDI (e opcionalmente o áudio) do Elektron
   Model:Cycles em imagens.

   Cada nota (trig) recebida vira uma forma:
   - trilha/máquina (KICK, SNARE, METAL, PERC, TONE, CHORD) → formato
   - velocity × nível/volume da trilha                     → tamanho e opacidade
   - frequência (nota + pitch, ou o pico real do áudio)      → cor e altura na tela
   - decay → quanto tempo dura; color/shape → detalhes do desenho;
     sweep → giro; contour → anéis; pan → posição horizontal;
     reverb → brilho; delay → ecos.
   A forma com mais energia no momento ganha um contorno ("mais alto agora").

   Sem dependências; Web MIDI funciona no Chrome/Edge (desktop e Android). */
(() => {
  "use strict";

  // ---------- constantes ----------
  // 0–5 são as máquinas do Cycles; 6 e 7 só aparecem com música (voz e efeitos)
  const MACHINES = ["KICK", "SNARE", "METAL", "PERC", "TONE", "CHORD", "VOZ", "FX", "BAIXO"];
  const TRACK_COLORS = ["--t1", "--t2", "--t3", "--t4", "--t5", "--t6"];
  // Mapeamento padrão de CCs do Model:Cycles. Confira no apêndice do manual;
  // dá pra corrigir no app com "Aprender".
  const DEFAULT_CC = {
    machine: 70, level: 95, volume: 7, pitch: 65, decay: 80, // CCs oficiais (manual OS 1.13, Apêndice A)
    color: 16, shape: 17, sweep: 18, contour: 19, pan: 10, delay: 12, reverb: 13,
  };
  const PARAMS = [
    ["machine", "Máquina", "formato"],
    ["level", "Track level", "tamanho"],
    ["volume", "Volume + dist", "tamanho"],
    ["pitch", "Pitch / tune", "cor e altura"],
    ["decay", "Decay", "duração"],
    ["color", "Color", "detalhe / saturação"],
    ["shape", "Shape", "nº de pontas/lados"],
    ["sweep", "Sweep", "giro"],
    ["contour", "Contour", "anéis"],
    ["pan", "Pan", "posição horizontal"],
    ["delay", "Delay send", "ecos"],
    ["reverb", "Reverb send", "brilho"],
  ];
  const STORE_KEY = "cycles-visual-v1";
  const APP_VERSION = 85;
  // quanto a imagem se mexe (câmera, zoom do kick, empurrões): o padrão é suave
  const MOTION = { suave: 0.4, medio: 0.7, intenso: 1 };
  const motionK = () => MOTION[settings.motion] ?? 0.4;

  // ---------- ajustes salvos ----------
  const settings = Object.assign(
    {
      channels: [1, 2, 3, 4, 5, 6],
      cc: { ...DEFAULT_CC },
      mode: "vivo",
      layout: "livre",
      palette: "espectro",
      inputId: "",
      clearOnPlay: false,
      onset: true,
      style: "3d",
      motion: "suave",
      sync: 0,
      showPanel: false,
      ref: "tudo",
      refFid: "media",
      // sessões ↔ patterns do Cycles (Program Change): mandar, receber, canal (0 = todos), esperar o pattern entrar
      pcSend: true,
      pcRecv: true,
      pcCh: 0,
      pcWait: true,
      // junções (dois mundos numa sessão): atravessar pro 2º mundo manda o Cycles pra este pattern
      // (-1 = os dois mundos no pattern da sessão). De fábrica, o pattern antigo da sessão que se juntou;
      // a sessão 1 (Escada ↔ Luzes) fica toda no A01 (pedido do usuário, v66).
      pcB: { el: -1, pt: 7, mp: 9, tb: 12 },
    },
    load()
  );
  settings.cc = Object.assign({ ...DEFAULT_CC }, settings.cc);
  settings.pcB = Object.assign({ el: -1, pt: 7, mp: 9, tb: 12 }, settings.pcB);
  if (!settings.pcBv66) { settings.pcB.el = -1; settings.pcBv66 = true; } // a v65 levava a sessão 1 pro A15: desfeito (uma vez; depois vale o ⚙)
  if (Number.isInteger(settings.pcTear)) { settings.pcB.pt = settings.pcTear; delete settings.pcTear; } // (v63: só a sessão 7)
  if (settings.cc.machine === 64) settings.cc.machine = 70; // a seleção de máquina é o CC 70 (versões antigas usavam 64)
  // PROJETO 2 pelo MIDI: qual TRILHA faz cada coisa (índice 0–5 = T1–T6; -1 = nenhuma)
  const P2_DEFAULT = { kick: 0, bass: 4, hat: 2, snare: 1, chord: 5 };
  // versão 48: os papéis voltam ao padrão do Cycles uma vez (um clique sem querer nas luzes do
  // rodapé trocava a trilha de um papel e ficava salvo)
  if (settings.p2ver !== 48) { settings.p2roles = { ...P2_DEFAULT }; settings.p2ver = 48; }
  settings.p2roles = Object.assign({ ...P2_DEFAULT }, settings.p2roles);
  const p2used = new Set();
  for (const k of Object.keys(P2_DEFAULT)) {
    let v = settings.p2roles[k];
    if (!Number.isInteger(v) || v < -1 || v > 5) v = P2_DEFAULT[k];
    if (v >= 0 && p2used.has(v)) v = -1; // uma trilha, um papel (ajuste salvo antes do CHORD existir)
    if (v >= 0) p2used.add(v);
    settings.p2roles[k] = v;
  }
  for (const k of Object.keys(settings.p2roles)) if (!(k in P2_DEFAULT)) delete settings.p2roles[k];
  if (!Array.isArray(settings.channels) || settings.channels.length !== 6 || !settings.channels.every((c) => Number.isInteger(c) && c >= 1 && c <= 16))
    settings.channels = [1, 2, 3, 4, 5, 6];
  // versão 12: o estilo 3D chega e vira o padrão (uma vez só; depois vale a escolha)
  settings.style = "3d"; // o app agora é só a experiência 3D

  const store = {
    get(k) { try { return localStorage.getItem("cycles-" + k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem("cycles-" + k, v); } catch { /* sem storage */ } },
  };
  function applyPanel() { document.body.classList.toggle("clean", !settings.showPanel); }
  function load() {
    try { return JSON.parse(localStorage.getItem(STORE_KEY)) || {}; } catch { return {}; }
  }
  function save() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(settings)); } catch { /* sem storage */ }
  }

  // ---------- estado das trilhas ----------
  const tracks = MACHINES.map((_, i) => ({
    machine: i, level: 100, volume: 90, pitch: 64, decay: 64, color: 64, shape: 64,
    sweep: 40, contour: 40, pan: 64, delay: 0, reverb: 0,
    lastVel: 0, lastNote: 60, energy: 0,
  }));
  Object.assign(tracks[6], { decay: 95, reverb: 75, sweep: 55, color: 50 }); // voz: longa e com véu
  Object.assign(tracks[7], { decay: 70, reverb: 45, color: 100 });
  Object.assign(tracks[8], { decay: 75, reverb: 25, sweep: 30, contour: 60 }); // baixo: massa lenta

  // ---------- DOM ----------
  const $ = (id) => document.getElementById(id);
  const stage = $("stage");
  const live = $("live");
  const lctx = live.getContext("2d");
  let W = 0, H = 0, DPR = 1;

  // ---------- paletas ----------
  const PALETTES = {
    espectro: {
      bg: "#07070a", dark: true,
      color(t, tr, sat) { return { h: (t * 285) % 360, s: 55 + sat * 40, l: 55 }; },
    },
    neon: {
      bg: "#050510", dark: true,
      color(t, tr, sat) {
        const base = [330, 190, 58, 140, 275, 20][tr.machine % 6];
        return { h: base + (t - 0.5) * 50, s: 80 + sat * 20, l: 52 + t * 16 };
      },
    },
    boogie: {
      bg: "#1b0f0b", dark: true,
      color(t, tr, sat) {
        const hues = [8, 28, 335, 172, 45, 285];
        return { h: hues[Math.min(5, Math.floor(t * 6))] + (tr.machine - 2.5) * 4, s: 62 + sat * 30, l: 50 + t * 12 };
      },
    },
    papel: {
      bg: "#efe9dc", dark: false,
      color(t, tr, sat) {
        const ink = [[0, 0, 12], [8, 68, 42], [214, 52, 28], [152, 45, 30], [282, 32, 40], [40, 80, 40]][tr.machine % 6];
        return { h: ink[0], s: ink[1] * (0.5 + sat * 0.5), l: ink[2] + t * 22 };
      },
    },
  };
  let show = false; // modo palco: tela preta, sem interface
  function pal() {
    const p = PALETTES[settings.palette] || PALETTES.espectro;
    return show && !p.dark ? PALETTES.espectro : p; // no palco o fundo é sempre preto
  }
  const hsla = (c, a, dl = 0) => `hsla(${c.h.toFixed(1)},${c.s.toFixed(1)}%,${Math.max(0, Math.min(100, c.l + dl)).toFixed(1)}%,${a.toFixed(3)})`;

  // ---------- utilidades ----------
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const n01 = (v) => clamp(v / 127, 0, 1);
  function rng(seed) {
    return () => {
      seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;
  const noteHz = (n) => 440 * Math.pow(2, (n - 69) / 12);
  const NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
  const noteName = (n) => NOTE_NAMES[((Math.round(n) % 12) + 12) % 12] + (Math.floor(Math.round(n) / 12) - 1);
  // 30 Hz → 0, 8 kHz → 1 (escala logarítmica)
  const hzT = (hz) => clamp(Math.log(hz / 30) / Math.log(8000 / 30), 0, 1);
  const now = () => performance.now() / 1000;

  // ---------- áudio (opcional) ----------
  const audio = {
    on: false, ctx: null, an: null, td: null, fd: null,
    rms: 0, slow: 0, hz: 0, bands: [0, 0, 0], tonal: 0, lastOnset: 0,
  };

  // um só AudioContext + analisador; entram nele o microfone/linha e/ou uma música
  function ensureCtx() {
    if (!audio.ctx) {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const an = ctx.createAnalyser();
      an.fftSize = 2048;
      an.smoothingTimeConstant = 0.15; // pouca suavização: precisa ver o ataque e o decaimento de cada batida
      Object.assign(audio, { ctx, an, td: new Float32Array(an.fftSize), fd: new Float32Array(an.frequencyBinCount) });
      try { setupP2Ears(ctx, an); } catch (e) { console.warn("Projeto 2: ouvido próprio indisponível", e); }
    }
    if (audio.ctx.state === "suspended") audio.ctx.resume();
    return audio.ctx;
  }
  // destrava o áudio dentro de um toque/clique (exigência do Safari/Chrome):
  // retoma o contexto, toca um silêncio curtinho e, no iPhone, pede o modo
  // "reprodução" pra tocar mesmo com a chave de silencioso ligada
  function unlockAudio() {
    try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch { /* sem suporte */ }
    const ctx = ensureCtx();
    try {
      const buf = ctx.createBuffer(1, 1, 22050);
      const src = ctx.createBufferSource();
      src.buffer = buf; src.connect(ctx.destination); src.start(0);
    } catch { /* ok */ }
    return ctx.resume ? ctx.resume() : Promise.resolve();
  }
  function audioStatus() {
    audio.on = !!(audio.stream || (music.el && !music.el.paused));
    $("bands").hidden = !audio.on;
    if (music.analysing) setPill("st-audio", `♪ analisando ${Math.round(music.progress * 100)}%`, "warn");
    else if (music.el && !music.el.paused) setPill("st-audio", "♪ " + music.name, "on");
    else if (audio.stream) setPill("st-audio", "Áudio ligado", "on");
    else setPill("st-audio", music.name ? "♪ pausada" : "Áudio desligado", "");
    $("btn-audio").classList.toggle("on", !!audio.stream);
    $("btn-music").classList.toggle("on", !!(music.el && !music.el.paused));
    $("btn-music").textContent = !music.name ? "Música" : music.el.paused ? "▶ Música" : "❚❚ Música";
    $("btn-music-pick").hidden = !music.name;
  }

  async function toggleAudio() {
    if (audio.stream) {
      audio.stream.getTracks().forEach((t) => t.stop());
      audio.mic.disconnect();
      audio.stream = null;
      audioStatus();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
      });
      const ctx = ensureCtx();
      audio.mic = ctx.createMediaStreamSource(stream);
      audio.mic.connect(audio.an); // só analisa, não toca de volta (sem microfonia)
      audio.stream = stream;
      audioStatus();
      toast("Áudio ligado: ligue a saída do Cycles na entrada de linha (ou deixe o microfone ouvir).");
    } catch (err) {
      toast("Não deu pra abrir o áudio: " + (err.message || err));
    }
  }

  // ---------- música de teste (arquivo do aparelho) ----------
  const music = { el: null, src: null, url: "", name: "", timeline: null, plan: null, idx: 0, lastT: 0, analysing: false, progress: 0, token: 0 };
  const VOICE_TRACK = { kick: 0, bass: 8, snare: 1, clap: 3, hat: 2, lead: 4, chord: 5, vocal: 6, fx: 7, accent: 7 };
  const VOICE_NAME = { kick: "kick", bass: "baixo", snare: "snare", clap: "clap", hat: "hi-hat", chord: "chords", lead: "lead", vocal: "vocal", fx: "efeitos", accent: "acentos" };

  // analisa a faixa inteira (em segundo plano) e troca a detecção ao vivo pela linha do tempo
  async function analyseFile(file) {
    const token = ++music.token;
    music.timeline = null;
    music.plan = null;
    setAct(0);
    if (!window.CyclesAnalise) return;
    music.analysing = true; music.progress = 0; audioStatus();
    try {
      const res = await window.CyclesAnalise.analyse(await file.arrayBuffer(), (p) => {
        if (token === music.token) { music.progress = p; audioStatus(); }
      });
      if (token !== music.token) return;
      music.timeline = res.events;
      music.duration = res.duration;
      music.bpm = res.bpm;
      music.plan = buildPlan();
      music.lastBar = null;
      music.idx = 0;
      music.lastT = -1;
      const resumo = Object.keys(VOICE_NAME).filter((k) => res.count[k]).map((k) => `${VOICE_NAME[k]} ${res.count[k]}`).join(" · ");
      log(`análise de "${music.name}"${res.bpm ? ` (${Math.round(res.bpm)} BPM)` : ""}: ${resumo}`);
      if (!show) toast("Música analisada — agora cada instrumento vira um tipo de imagem.");
    } catch (e) {
      if (token === music.token) { log("análise falhou: " + (e && e.message)); toast("Não consegui analisar a música; seguindo com a detecção ao vivo."); }
    } finally {
      if (token === music.token) { music.analysing = false; audioStatus(); }
    }
  }
  // dispara os instrumentos da linha do tempo no tempo da música
  // o tempo da música "que está saindo da caixa agora": desconta o atraso de saída
  // do áudio (Bluetooth chega a 0,2 s) e soma o ajuste fino de sincronia do ⚙
  function musicTime() {
    const lat = audio.ctx ? (audio.ctx.outputLatency || 0) + (audio.ctx.baseLatency || 0) : 0;
    return music.el.currentTime - lat + (settings.sync || 0) / 1000;
  }
  function tickMusic() {
    if (!music.timeline || !music.el || music.el.paused) return;
    const ct = musicTime();
    // roteiro: o ato do bloco atual; a forma muda a cada 4 compassos
    if (music.plan) {
      const b = Math.max(0, Math.floor(ct / music.plan.blockLen));
      const act = music.plan.acts[Math.min(music.plan.acts.length - 1, b)];
      if (act !== story.act) setAct(act);
      const bar = music.bpm ? Math.floor(ct / (240 / music.bpm)) : Math.floor(ct / 8);
      if (bar !== music.lastBar) {
        if (music.lastBar != null && bar > 0 && bar % 4 === 0) storyShape();
        music.lastBar = bar;
      }
    }
    if (ct < music.lastT - 0.3) music.idx = 0; // deu a volta (loop) ou voltou
    const ev = music.timeline;
    while (music.idx < ev.length && ev[music.idx].t <= ct) {
      const e = ev[music.idx++];
      if (ct - e.t < 0.25) {
        spawn(VOICE_TRACK[e.v], e.note, e.vel, "musica", { kind: e.v === "accent" ? "acento" : e.kind });
        // no drop (impacto depois de um riser) nasce uma imagem nova
        if (e.kind === "impacto" && usesArt()) newArtRef();
      }
    }
    music.lastT = ct;
  }
  function pickMusic() { unlockAudio(); $("inp-music").click(); }
  function loadMusic(file) {
    const ctx = ensureCtx();
    if (!music.el) {
      music.el = new Audio();
      music.el.loop = true;
      music.el.preload = "auto";
      music.src = ctx.createMediaElementSource(music.el);
      music.src.connect(audio.an);
      music.src.connect(ctx.destination); // e toca nas caixas
      ["play", "pause", "ended"].forEach((ev) => music.el.addEventListener(ev, audioStatus));
      music.el.addEventListener("error", () => toast("Esse arquivo não abriu aqui. Tente MP3, M4A ou WAV (arquivo baixado no aparelho, não só na nuvem)."));
    }
    if (music.url) URL.revokeObjectURL(music.url);
    music.url = URL.createObjectURL(file);
    music.name = file.name.replace(/\.[^.]+$/, "");
    music.el.src = music.url;
    analyseFile(file);
    if (demo.on) stopDemo();
    $("empty").hidden = true;
    startMusic();
    audioStatus();
  }
  // tenta tocar; se o navegador barrar, mostra um botão grande pra um toque só
  function startMusic() {
    const ctx = ensureCtx();
    ctx.resume().catch(() => {});
    music.el.play().then(() => {
      if (ctx.state !== "running") return askTap();
      $("tap-play").hidden = true;
      toast(`Tocando: ${music.name}. Espaço pausa.`);
    }).catch(askTap);
  }
  function askTap() {
    const b = $("tap-play");
    b.hidden = false;
    b.onclick = () => {
      unlockAudio().finally(() => {
        music.el.play().then(() => { b.hidden = true; audioStatus(); toast(`Tocando: ${music.name}`); })
          .catch((e) => toast("O navegador não deixou tocar: " + (e.message || e)));
      });
    };
  }
  function toggleMusic() {
    if (!music.name) return pickMusic();
    unlockAudio();
    if (music.el.paused) startMusic(); else music.el.pause();
    if (show) hint(music.el.paused ? "Música pausada" : "♪ " + music.name, 1200);
  }

  function analyseAudio() {
    if (!audio.on) return;
    const { an, td, fd } = audio;
    an.getFloatTimeDomainData(td);
    let sum = 0;
    for (let i = 0; i < td.length; i++) sum += td[i] * td[i];
    const rms = Math.sqrt(sum / td.length);
    audio.rms = rms;
    audio.slow = audio.slow * 0.97 + rms * 0.03;

    an.getFloatFrequencyData(fd);
    const binHz = audio.ctx.sampleRate / an.fftSize;
    let peak = 0, peakI = 0, total = 0;
    const b = [0, 0, 0], bp = [0, 0, 0], bpi = [1, 1, 1];
    let lowE = 0, lowPk = 0, lowPkI = 1, clickE = 0; // grave (30–160 Hz), seu pico, e o "click" (2–6 kHz)
    let snE = 0, snPk = 0, snN = 0, snLog = 0, hiE = 0;
    const chroma = new Float32Array(12); // energia por nota (C..B) na região dos acordes // faixa da caixa/clap (900–5000 Hz), se é ruído, e o agudo (6–12 kHz)
    for (let i = 1; i < fd.length; i++) {
      const hz = i * binHz;
      if (hz < 25 || hz > 12000) continue;
      const p = Math.pow(10, fd[i] / 10);
      total += p;
      if (p > peak) { peak = p; peakI = i; }
      const k = hz < 250 ? 0 : hz < 2000 ? 1 : 2;
      b[k] += p;
      if (p > bp[k]) { bp[k] = p; bpi[k] = i; }
      if (hz >= 30 && hz < 160) lowE += p;
      if (hz >= 30 && hz < 220 && p > lowPk) { lowPk = p; lowPkI = i; }
      if (hz >= 2000 && hz < 6000) clickE += p;
      if (hz >= 900 && hz < 5000) { snE += p; snN++; snLog += Math.log(p + 1e-20); if (p > snPk) snPk = p; }
      if (hz >= 6000 && hz < 12000) hiE += p;
      if (hz >= 200 && hz < 1100) chroma[((Math.round(12 * Math.log2(hz / 440) + 69) % 12) + 12) % 12] += p;
    }
    // tom do grave com interpolação entre as faixas do espectro (sem isso a medida
    // anda em degraus de ~23 Hz e o mesmo kick parece cair de tom ora sim, ora não)
    let lowHz = lowPkI * binHz;
    if (lowPkI > 1 && lowPkI < fd.length - 1) {
      const a = fd[lowPkI - 1], c0 = fd[lowPkI], c = fd[lowPkI + 1], den = a - 2 * c0 + c;
      if (den < 0) lowHz = (lowPkI + clamp((0.5 * (a - c)) / den, -0.5, 0.5)) * binHz;
    }
    audio.hz = peakI * binHz;
    audio.tonal = total ? peak / total : 0;
    const max = Math.max(b[0], b[1], b[2], 1e-12);
    audio.bands = b.map((v) => v / max);

    // batidas pelo áudio (quando não chega MIDI): cada faixa de frequência tem
    // seu próprio detector — grave vira KICK, médio vira SNARE/PERC/TONE, agudo vira METAL
    const t = now();
    const playing = music.el && !music.el.paused;
    // com o botão Áudio ligado, sempre escuta as batidas (o som do Cycles pelo USB pode vir baixo: piso pequeno)
    if (!(settings.onset || playing || audio.stream) || (playing && music.timeline) || t - lastMidiNote < 3 || rms < 0.002) {
      audio.bandSlow = audio.bandSlow || [0, 0, 0];
      return;
    }
    const e = b.map(Math.sqrt);
    const slow = audio.bandSlow || (audio.bandSlow = e.slice());
    audio.clickSlow = (audio.clickSlow ?? clickE) * 0.95 + clickE * 0.05;

    // KICK × BAIXO ao vivo: uma batida grave fica "em análise" por ~75 ms.
    // Kick: a nota despenca logo depois do ataque. Baixo: a nota fica parada.
    // Só o kick vira o círculo.
    if (audio.sDbMax != null) audio.sDbMax -= 0.004;
    if (audio.hDbMax != null) audio.hDbMax -= 0.004;
    if (audio.kDbMax != null) audio.kDbMax -= 0.004;
    // ACORDE = COR DO FUNDO (contínua): se 3+ notas soam juntas com força na região
    // média, a nota mais forte define o tom (círculo das quintas) e o volume, a intensidade
    if (audio.stream || (music.el && !music.el.paused)) {
      let cmax = 0, root = 0, ctot = 0;
      for (let k = 0; k < 12; k++) { ctot += chroma[k]; if (chroma[k] > cmax) { cmax = chroma[k]; root = k; } }
      let notes = 0;
      for (let k = 0; k < 12; k++) if (chroma[k] > cmax * 0.35) notes++;
      // acorde de verdade: 3+ notas e volume na região média que pese frente ao grave
      // (os harmônicos de um baixo sozinho também somam 3 notas, mas bem fracos)
      // quanto da energia média é só HARMÔNICO do grave (múltiplos inteiros da nota do baixo)?
      let harm = 0, all = 0;
      if (lowHz > 25) {
        for (let i = Math.ceil(200 / binHz); i < Math.min(fd.length, 1100 / binHz); i++) {
          const p = Math.pow(10, fd[i] / 10), r = (i * binHz) / lowHz, dev = Math.abs(r - Math.round(r)) * lowHz;
          all += p;
          if (dev < binHz * 1.2) harm += p;
        }
      }
      const harmFrac = all > 0 ? harm / all : 0;
      if (notes >= 3 && cmax > 0 && ctot > lowE * 0.15 && harmFrac < 0.45) {
        const db = 10 * Math.log10(ctot + 1e-12);
        audio.cDbMax = Math.max(db, (audio.cDbMax ?? db) - 0.004);
        const target = clamp((db - (audio.cDbMax - 24)) / 24, 0, 1);
        setChord(root, target, 1.2);
      }
    }
    // COR DO BAIXO contínua no modo Áudio: a cada quadro lê a nota e o volume do grave
    // (fora dos ~120 ms de cada kick) e pinta a tela; nada de esperar uma "batida"
    if (audio.stream || (music.el && !music.el.paused)) {
      const sinceKick = t - (audio.lastKickT ?? -9);
      if (sinceKick > 0.12 && lowE > 0 && lowHz > 25) {
        const db = 10 * Math.log10(lowE + 1e-12);
        audio.bDbMax = Math.max(db, (audio.bDbMax ?? db) - 0.004);
        const target = clamp((db - (audio.bDbMax - 30)) / 30, 0, 1);
        const u = clamp(Math.log(lowHz / 35) / Math.log(220 / 35), 0, 1);
        const h = (8 - u * 128 + 360) % 360;
        // suaviza só um pouco (responde rápido, sem piscar)
        tint.h = tint.amt > 0.05 ? tint.h + ((((h - tint.h) % 360) + 540) % 360 - 180) * 0.35 : h;
        tint.amt = Math.max(tint.amt * tintNow(t) * 0.9, Math.pow(target, 0.9));
        tint.t0 = t; tint.dur = 0.6;
      }
    } // o teto desce bem devagar (~0,25 dB/s): baixar o volume encolhe o círculo de verdade
    const pend = audio.lowPend;
    if (pend) {
      const age = t - pend.t0;
      if (age < 0.03) pend.peak = Math.max(pend.peak, lowE);
      if (pend.f0 == null && age >= 0.012) pend.f0 = lowHz;
      // kick curtíssimo (decay no zero): aos ~40 ms o grave já sumiu — só kick faz isso,
      // então decide logo (o círculo aparece mais cedo)
      const goneFast = age >= 0.04 && lowE < pend.peak * 0.08;
      if (age >= 0.075 || goneFast) {
        audio.lowPend = null;
        const decay = lowE / (pend.peak + 1e-12);
        const glide = pend.f0 && lowHz ? pend.f0 / lowHz : 1;
        const learned = classifyLow({ glide, click: pend.click, decay }); // sempre alimenta o histórico (kick e baixo)
        // com o clock do Cycles chegando: batida grave com estalo que cai NO TEMPO é kick,
        // mesmo com o baixo tocando junto (o baixo "alonga" o som e confundia o aprendizado)
        let onBeat = false;
        if (clock.running && clock.bpm && clock.quarterT != null) {
          const P = 60 / clock.bpm, ph = (((pend.t0 - clock.quarterT) % P) + P) % P;
          onBeat = Math.min(ph, P - ph) < 0.06;
        }
        const isKick = goneFast || learned || (onBeat && pend.click > 1.2);
        // FORÇA contínua em decibéis, relativa ao kick mais forte dos últimos ~20 s
        // (ganho automático lento): 30 dB de faixa útil, cada pequena mudança de volume conta.
        const db = 10 * Math.log10(pend.peak + 1e-12);
        audio.kDbMax = Math.max(db, audio.kDbMax ?? db);
        const v = clamp((db - (audio.kDbMax - 30)) / 30, 0.01, 1);
        const vel = 1 + 126 * v;
        if (isKick) audio.lastKickT = pend.t0;
        spawn(isKick ? 0 : 8, pend.note, vel, "audio", { exactVel: vel });
        log(`áudio: grave → ${isKick ? "KICK (círculo)" : "baixo"} · força ${Math.round(v * 100)}% · tom ${glide.toFixed(2)} · estalo ${pend.click.toFixed(1)}`);
      }
    }
    const last = audio.bandLast || (audio.bandLast = [0, 0, 0]);
    const TH = [1.22, 1.4, 1.5], REF = [0.2, 0.12, 0.09]; // grave mais sensível: kick baixo também conta
    const hit = [false, false, false];
    for (let i = 0; i < 3; i++) {
      const ratio = slow[i] > 0 ? e[i] / slow[i] : 0;
      if (ratio > TH[i] && t - last[i] > REF[i]) {
        hit[i] = true;
        last[i] = t;
        const vel = clamp(Math.round(35 + (ratio - 1) * 110 + rms * 160), 20, 127);
        const note = 69 + 12 * Math.log2(Math.max(20, bpi[i] * binHz) / 440);
        if (i === 0) {
          // grave: decide kick ou baixo daqui a ~75 ms
          if (!audio.lowPend) audio.lowPend = { t0: t, peak: lowE, f0: null, click: clickE / (audio.clickSlow + 1e-12), vel, note };
          slow[i] = slow[i] * 0.94 + e[i] * 0.06;
          continue;
        }
        if (i === 1) { slow[i] = slow[i] * 0.94 + e[i] * 0.06; continue; } // médio: caixa/clap têm detector próprio (abaixo)
        if (i === 2) {
          // HI-HAT (agudo): força contínua em dB, como o kick e a caixa
          const db = 10 * Math.log10(b[2] + 1e-12);
          audio.hDbMax = Math.max(db, audio.hDbMax ?? db);
          const hv = clamp((db - (audio.hDbMax - 18)) / 18, 0.01, 1), hvel = 1 + 126 * hv; // faixa curta: acento salta
          spawn(2, 90, hvel, "audio", { exactVel: hvel });
          slow[i] = slow[i] * 0.94 + e[i] * 0.06;
          continue;
        }
        const tr = audio.tonal > 0.1 ? 4 : bpi[1] * binHz < 900 ? 3 : 1;
        spawn(tr, note, vel, "audio");
      }
      slow[i] = slow[i] * 0.94 + e[i] * 0.06;
    }
    // REVERB da caixa, medido na cauda: quanto o médio ainda soa 100–300 ms depois do
    // ataque (em dB relativo ao pico; −30 dB ou menos = seco, −6 dB = muito reverb)
    if (audio.snLine && audio.snT0 != null) {
      const age = t - audio.snT0;
      if (age > 0.1 && age < 0.3) {
        const rel = 10 * Math.log10((snE + 1e-12) / (audio.snPeak + 1e-12));
        audio.snLine.rv = Math.max(audio.snLine.rv, clamp((rel + 18) / 12, 0, 1)); // só cauda longa de verdade conta
      } else if (age >= 0.3) audio.snLine = null;
    }
    // SNARE/CLAP: detector próprio em 900–5000 Hz (o kick não atrapalha), só se ali
    // for RUÍDO (caixa e clap são ruído; nota de synth e kick têm pico definido) e
    // se pesar mais no médio que no agudo (o hi-hat mora acima de 6 kHz).
    // Força contínua em dB, como o kick.
    {
      const se = Math.sqrt(snE);
      audio.snSlow = (audio.snSlow ?? se);
      const ratio = audio.snSlow > 0 ? se / audio.snSlow : 0;
      const flat = snN ? Math.exp(snLog / snN) / (snE / snN + 1e-20) : 0; // 1 = ruído puro, ~0 = nota
      const mid = snE / (snE + hiE + 1e-20); // caixa/clap pesam no médio; hi-hat mora acima de 6 kHz
      const okNoise = flat > 0.2, okMid = mid > 0.22; // um pouco mais permissivo (caixas com corpo forte, como a do Cycles)
      if (ratio > 1.5 && (!okNoise || !okMid) && t - (audio.snRej ?? -9) > 0.25) {
        audio.snRej = t; // registra no monitor por que uma batida no médio NÃO virou linha (diagnóstico)
        log(`áudio: médio ignorado · ruído ${flat.toFixed(2)}${okNoise ? "" : " (baixo)"} · médio ${mid.toFixed(2)}${okMid ? "" : " (baixo)"}`);
      }
      // volume de verdade: a caixa precisa pesar no som todo (um chiado baixinho que
      // "sobe" em relação a quase nada não conta — era o que fazia a linha aparecer sem caixa)
      const loudEnough = snE > (b[0] + b[1] + b[2]) * 0.01;
      if (ratio > 1.5 && okNoise && okMid && loudEnough && t - (audio.snLast ?? -9) > 0.15) {
        audio.snLast = t;
        const db = 10 * Math.log10(snE + 1e-12);
        audio.sDbMax = Math.max(db, audio.sDbMax ?? db);
        const v = clamp((db - (audio.sDbMax - 30)) / 30, 0.01, 1), sv = 1 + 126 * v;
        audio.snPeak = snE; audio.snT0 = t;
        spawn(1, 50, sv, "audio", { exactVel: sv });
        log(`áudio: médio → SNARE/CLAP (linha) · força ${Math.round(v * 100)}% · ruído ${flat.toFixed(2)}`);
      }
      audio.snSlow = audio.snSlow * 0.93 + se * 0.07;
    }
    // grave + médio juntos e com tom definido → um acorde (mancha de cor) de vez em quando
    if (hit[0] && hit[1] && audio.tonal > 0.05 && Math.random() < 0.5) {
      spawn(5, 69 + 12 * Math.log2(Math.max(40, audio.hz) / 440), 80, "audio");
    }
  }

  // Separa kick × baixo APRENDENDO com o som que está tocando: guarda as últimas
  // batidas graves e divide em dois grupos pela "cara de kick" (queda de tom,
  // estalo, some rápido). Se só existe um grupo (só kick tocando, ou kick e baixo
  // idênticos), vale kick — o círculo nunca some por excesso de rigor.
  const lowHist = [];
  function classifyLow(f) {
    const lg = Math.log(Math.max(0.5, f.glide)), lc = Math.log(Math.max(0.05, f.click)), ld = Math.log(Math.max(0.01, f.decay));
    lowHist.push([lg, lc, ld]);
    if (lowHist.length > 48) lowHist.shift();
    if (f.glide > 1.3) return true; // queda de tom clara: kick com certeza
    if (lowHist.length < 8) return true;
    // desvio com piso: batidas quase iguais (só kick) não podem virar "dois grupos" por ruído
    const FLOOR = [0.15, 0.7, 0.4];
    const stat = (k) => {
      const v = lowHist.map((x) => x[k]), m = v.reduce((a, b) => a + b, 0) / v.length;
      return [m, Math.max(FLOOR[k], Math.sqrt(v.reduce((a, b) => a + (b - m) * (b - m), 0) / v.length))];
    };
    const [mg, sg] = stat(0), [mc, sc] = stat(1), [md, sd] = stat(2);
    const score = (x) => 1.0 * (x[0] - mg) / sg + 0.7 * (x[1] - mc) / sc - 0.5 * (x[2] - md) / sd;
    const sc0 = lowHist.map(score).sort((a, b) => a - b);
    let lo = sc0[Math.floor(sc0.length * 0.25)], hi = sc0[Math.floor(sc0.length * 0.75)];
    for (let it = 0; it < 10; it++) {
      const A = [], B = [];
      sc0.forEach((v) => (Math.abs(v - lo) <= Math.abs(v - hi) ? A : B).push(v));
      if (A.length) lo = A.reduce((a, b) => a + b, 0) / A.length;
      if (B.length) hi = B.reduce((a, b) => a + b, 0) / B.length;
    }
    const cut = (lo + hi) / 2, nLow = sc0.filter((v) => v < cut).length;
    // um grupo só (ou um "grupo" minúsculo de ruído): tudo é kick
    if (hi - lo < 2.0 || nLow < sc0.length * 0.2 || nLow > sc0.length * 0.8) return true;
    return score([lg, lc, ld]) > cut;
  }

  function drawBands() {
    if (!audio.on) return;
    const ids = ["b-low", "b-mid", "b-high"];
    ids.forEach((id, i) => {
      const el = $(id);
      el.style.setProperty("--v", Math.round(audio.bands[i] * clamp(audio.rms * 8, 0, 1) * 100) + "%");
      el.parentElement.classList.toggle("top", audio.rms > 0.005 && audio.bands[i] === 1);
    });
    $("b-hz").textContent = audio.rms > 0.005 ? Math.round(audio.hz) + " Hz" : "— Hz";
  }

  // ---------- formas ----------
  let shapes = [];
  let lastMidiNote = -99;
  const lastTrNote = [-99, -99, -99, -99, -99, -99]; // última nota MIDI de cada trilha (Projeto 2 mostra quem está mandando)

  // avisa o Projeto 2 (com o andamento do clock MIDI, se estiver chegando).
  // Cada papel segue a SUA trilha: se a trilha do kick está mandando notas MIDI, o kick vem
  // só do MIDI (exato); se não está, vem do ouvido próprio do Projeto 2 (áudio). Uma trilha
  // mandando MIDI não cala as outras.
  const midiLive = () => now() - lastMidiNote < 4;
  // uma trilha que mandou nota MIDI no último minuto é SÓ MIDI: o som nunca chuta por ela
  // (nem nos compassos em que ela fica quieta, como o acorde que toca a cada 2 compassos)
  const trackLive = (tr) => tr >= 0 && tr < 6 && now() - lastTrNote[tr] < 60;

  // ---------- quem é quem, pelo MIDI ----------
  // Com o play dado no Cycles, cada nota MIDI cai num passo exato do compasso (16 passos).
  // Pelo ritmo dá pra saber: o KICK do house bate nos 4 tempos (passos 1, 5, 9, 13) e a CAIXA
  // nos tempos 2 e 4 (passos 5 e 13). Se a trilha escolhida pro kick (ou pra caixa) não toca
  // assim e OUTRA trilha toca, o papel vai pra ela (aparece "auto" na luz do rodapé).
  const trSteps = [[], [], [], [], [], []]; // últimos passos (contados desde o play) de cada trilha
  function noteStep(tr) {
    if (!(clock.synced && clock.running)) return;
    const st = Math.round(clock.ticks / 6);
    const a = trSteps[tr];
    if (a[a.length - 1] !== st) a.push(st);
    if (a.length > 48) a.shift();
  }
  function rhythmOf(tr) {
    const cur = Math.round(clock.ticks / 6), a = trSteps[tr].filter((x) => cur - x < 32 && cur - x >= 0); // 2 compassos
    const has = (x) => a.includes(x);
    const beats = [];
    // os últimos 8 tempos já passados — só desde que a trilha começou a tocar (o kick que entra
    // depois de uma intro é julgado pelos tempos em que já toca, não pelo silêncio de antes)
    const from = a.length ? Math.floor(Math.min(...a) / 4) * 4 : cur;
    for (let b = Math.floor(cur / 4) * 4 - 28; b <= cur - 4; b += 4) if (b >= 0 && b >= from) beats.push(b);
    const onBeats = beats.filter(has).length;
    const back = beats.filter((b) => (b / 4) % 2 === 1), front = beats.filter((b) => (b / 4) % 2 === 0);
    const miss = beats.length >= 8 ? 1 : 0; // em 2 compassos, perdoa uma nota que faltou
    return {
      n: a.length,
      judged: beats.length >= 4, // já tocou pelo menos 4 tempos: dá pra julgar o ritmo
      four: beats.length >= 4 && onBeats >= beats.length - miss && a.length <= beats.length * 1.5,  // bate nos 4 tempos (chimbal em colcheia não)
      backbeat: back.length >= 2 && back.filter(has).length >= back.length - miss && front.filter(has).length <= miss, // 2 e 4
    };
  }
  // O ajuste é FIRME: só troca o papel de uma trilha que está tocando e NUNCA bateu daquele jeito
  // desde o play (então uma virada do kick, ou uma intro sem kick com outra trilha nos 4 tempos,
  // não passam o papel pra ninguém). Quando troca, fica salvo no ⚙: da próxima vez já começa certo.
  const p2sess = { ok: {}, auto: {} }; // zera a cada play
  let p2mapT = -9;
  function p2Roles() {
    const t = now();
    if (t - p2mapT >= 0.25 && settings.p2auto !== false && clock.synced && clock.running && clock.ticks >= 6 * 16) {
      p2mapT = t;
      const R = [0, 1, 2, 3, 4, 5].map((tr) => (t - lastTrNote[tr] < 8 ? rhythmOf(tr) : { n: 0 }));
      const check = (role, test, avoid) => {
        const cur = settings.p2roles[role];
        if (cur >= 0 && R[cur][test]) { p2sess.ok[role] = true; return; }
        if (p2sess.ok[role] || cur < 0) return;  // já bateu certo neste play (virada) ou "nenhuma" escolhida
        if (!R[cur].judged) return;              // a trilha escolhida não está tocando (intro) ou acabou de entrar: espera
        const c = [0, 1, 2, 3, 4, 5].filter((tr) => tr !== cur && tr !== avoid && R[tr][test]);
        if (c.length !== 1) return;              // nenhuma ou mais de uma: fica como está
        setP2Role(role, c[0]);                   // a trilha que estava com outro papel fica sem papel
        p2sess.ok[role] = true; p2sess.auto[role] = true;
      };
      check("kick", "four", -1);
      check("snare", "backbeat", settings.p2roles.kick);
    }
    return { roles: settings.p2roles, auto: p2sess.auto };
  }
  const roleOf = (tr) => { const r = p2Roles().roles; return Object.keys(r).find((k) => r[k] === tr) || null; };
  // ---------- máquinas por pista (motor FM) × papéis ----------
  // a máquina de cada pista é a verdade: vem do CC 70 do Cycles, do painel FM ou dos papéis do ⚙
  function fmSyncFromRoles() {
    const fm = window.CyclesFM; if (!fm) return;
    const r = settings.p2roles;
    for (let tr = 0; tr < 6; tr++) {
      const role = Object.keys(r).find((k) => r[k] === tr);
      const cur = fm.tracks[tr].raw.machine;
      if (role) { if (fm.ROLE[cur] !== role) fm.setMachine(tr, fm.MACHINE_OF_ROLE[role], "⚙"); }
      else if (r[fm.ROLE[cur]] !== undefined && r[fm.ROLE[cur]] !== tr) fm.setMachine(tr, 3, "⚙"); // perdeu o papel: PERC
    }
  }
  if (window.CyclesFM) {
    // a máquina mudou (CC 70 do Cycles ou painel): os papéis do ⚙ acompanham
    window.CyclesFM.onMeta((m) => {
      if (m.kind !== "machine" || fmSyncing) return;
      const role = window.CyclesFM.ROLE[m.machine], r = settings.p2roles;
      for (const k of Object.keys(r)) if (r[k] === m.track && k !== role) r[k] = -1;
      if (role in r) r[role] = m.track;
      save(); renderP2Roles();
    });
  }
  let fmSyncing = false;
  fmSyncing = true; try { fmSyncFromRoles(); } finally { fmSyncing = false; } // começa com as máquinas dos papéis salvos
  function emitP2(type, amount, source = "audio") {
    if (source === "audio" && trackLive(p2Roles().roles[type])) return;
    const pc = p2Clock();
    const bpm = pc ? 60 / pc.P : null;
    const grid = !!pc; // separando kick × baixo pelo tempo do Cycles
    window.dispatchEvent(new CustomEvent("cycles:hit", { detail: { type, amount, bpm, source, grid } }));
  }

  // ---------- PROJETO 2: ouvido próprio ----------
  // Separado da Sessão 1 e nunca desliga (nem quando outras trilhas mandam MIDI).
  // O som passa por filtros em 5 faixas e a energia de cada uma é medida a cada quadro;
  // quem decide o que é kick, baixo, hi-hat, caixa e chord é o js/p2-ouvido.js.
  //   sub-grave (<90 Hz) · grave (90–260 Hz) · 300–1000 Hz (acordes) · médio (1–5 kHz) · agudo (>7 kHz)
  let p2ears = null;
  function setupP2Ears(ctx, an) {
    if (!window.CyclesOuvido) return;
    const f = (type, hz) => { const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = hz; n.Q.value = 0.707; return n; };
    const sr = ctx.sampleRate;
    const ear = (chain, ms) => {
      let prev = an; // o analisador principal deixa o som passar intacto
      for (const n of chain) { prev.connect(n); prev = n; }
      const a = ctx.createAnalyser();
      a.fftSize = 2048; a.smoothingTimeConstant = 0;
      prev.connect(a);
      return { an: a, td: new Float32Array(a.fftSize), win: Math.min(2048, Math.round((sr * ms) / 1000)) };
    };
    p2ears = {
      bands: {
        sub: ear([f("lowpass", 90), f("lowpass", 90)], 14),
        low: ear([f("highpass", 90), f("highpass", 90), f("lowpass", 260), f("lowpass", 260)], 12),
        harm: ear([f("highpass", 300), f("lowpass", 1000)], 10),
        mid: ear([f("highpass", 1000), f("highpass", 1000), f("lowpass", 5000)], 6),
        hi: ear([f("highpass", 7000), f("highpass", 7000)], 6),
      },
      lv: { sub: -140, low: -140, harm: -140, mid: -140, hi: -140 },
      brain: window.CyclesOuvido.create(),
    };
  }
  // um dos projetos (escada ou orbital) na tela
  const P2_CANVAS = ["canvas3", "canvas4", "canvas5", "canvas6", "canvas7", "canvas8", "canvas9", "canvas10", "canvas11", "canvas12", "canvas13", "canvas15", "canvas16", "canvas17", "canvas18", "canvas19", "canvas20", "canvas21", "canvas22", "canvas23"];
  const p2Canvas = () => P2_CANVAS.map((id) => $(id)).find((c) => c && !c.hidden) || null;
  const p2On = () => !!p2Canvas();
  // planura do espectro numa faixa (1 = ruído puro, perto de 0 = tom): caixa/clap × acorde/nota
  function flatness(lo, hi) {
    const fd = audio.fd, bh = audio.ctx.sampleRate / audio.an.fftSize;
    let n = 0, sl = 0, sp = 0;
    for (let i = Math.ceil(lo / bh); i < Math.min(fd.length, hi / bh); i++) { const q = Math.pow(10, fd[i] / 10); sp += q; sl += Math.log(q + 1e-20); n++; }
    return n ? Math.exp(sl / n) / (sp / n + 1e-20) : 0;
  }
  // o tempo do Cycles, como o ouvido do Projeto 2 precisa: duração do tempo e onde cai um tempo.
  // Vale também SEM o play (Cycles já tocando quando conectou): os ticks chegando bastam — a fase
  // dos tempos fica fora do lugar, mas fixa, e o lugar do kick é aprendido dos próprios kicks.
  function p2Clock() {
    const ticking = now() - clock.tickT < 0.5;
    if (!(clock.bpm && clock.qTp != null && ticking && (clock.running || !clock.stopped))) return null;
    return { P: 60 / clock.bpm, qT: clock.qTp, synced: !!(clock.synced && clock.running) };
  }
  function p2Listen(t) {
    const E = p2ears;
    if (!E || !audio.on || !p2On()) return;
    const playing = music.el && !music.el.paused;
    if (playing && music.timeline) return; // música analisada: o Projeto 2 recebe a linha do tempo
    for (const k in E.bands) {
      const B = E.bands[k];
      B.an.getFloatTimeDomainData(B.td);
      let s = 0;
      for (let i = B.td.length - B.win; i < B.td.length; i++) s += B.td[i] * B.td[i];
      E.lv[k] = 10 * Math.log10(s / B.win + 1e-14);
    }
    let fl = null, tn = null;
    const frame = {
      t, lv: E.lv, clock: p2Clock(),
      flat: () => (fl == null ? (fl = flatness(1000, 5000)) : fl),   // ruído no médio (caixa)
      tonal: () => (tn == null ? (tn = flatness(250, 2000)) : tn),   // tom no médio-grave (acorde)
    };
    if (window.__P2FR) window.__P2FR.push([music.el ? +music.el.currentTime.toFixed(4) : t, +t.toFixed(4),
      ...["sub", "low", "harm", "mid", "hi"].map((k) => +E.lv[k].toFixed(2)), +frame.flat().toFixed(4), +frame.tonal().toFixed(4)]); // testes: grava o quadro
    for (const e of E.brain.step(frame)) emitP2(e.type, e.v);
  }

  function spawn(trIndex, note, vel, source = "midi", extra = {}) {
    const tr = tracks[trIndex];
    if (!tr) return;
    vel = clamp(extra.exactVel ?? (Math.round(vel) || 64), 1, 127); // força fracionária: sem degraus
    const t = now();
    if (note == null) note = audio.on && audio.hz ? 69 + 12 * Math.log2(audio.hz / 440) : 60;
    if (!isFinite(note)) note = 60;
    tr.lastVel = vel;
    tr.lastNote = note;

    const effNote = note + (tr.pitch - 64) / 2.5;
    let hz = noteHz(effNote);
    if (source === "midi" && audio.on && audio.rms > 0.01 && audio.hz) hz = audio.hz; // o Cycles soando de verdade
    const ft = hzT(hz);

    const v = n01(vel);
    const lvl = n01(tr.level) * (0.55 + 0.45 * n01(tr.volume) * 1.25);
    const audioK = audio.on ? clamp(0.75 + audio.rms * 4, 0.75, 1.6) : 1;
    let r = (0.018 + 0.15 * Math.pow(v, 1.4)) * (0.35 + 0.65 * lvl) * audioK;
    if (trIndex === 0 || tr.machine === 0) r *= 1.15;

    const { x, y } = place(trIndex, tr, ft);

    shapes.push({
      tr: trIndex, m: tr.machine, x, y, r, hz, ft, vel, source,
      born: t, life: 0.18 + Math.pow(n01(tr.decay), 1.6) * 3.6,
      alpha: 0.35 + 0.65 * v,
      rot: Math.random() * Math.PI * 2,
      spin: (n01(tr.sweep) - 0.2) * 3 * (Math.random() < 0.5 ? -1 : 1),
      sat: n01(tr.color), shape: n01(tr.shape), contour: n01(tr.contour),
      delay: n01(tr.delay), reverb: n01(tr.reverb),
      color: pal().color(ft, tr, n01(tr.color)),
      ou: 0, ov: 0,
      seed: (Math.random() * 1e9) | 0,
      kind: extra.kind,
      stamped: false,
    });
    const sh = shapes[shapes.length - 1];
    if (refs.cur) {
      const j = fid().jitter;
      sh.ou = (Math.random() - 0.5) * j; sh.ov = (Math.random() - 0.5) * j;
      sh.color = refBaseColor(x, y, sh.ou, sh.ov, sh.color);
    }
    if (sh.m === 0) kickRings.push({ born: t, v: n01(vel) }); // kick = círculo 2D nascendo
    if (sh.m === 1 || sh.m === 3) {
      // snare/clap = linha horizontal. Reverb = distorção: pelo MIDI vem do knob REVERB
      // SEND da trilha; pelo Áudio é medido na cauda do som (atualizado ao vivo)
      const line = { born: t, v: n01(vel), rv: source === "audio" ? 0 : n01(tr.reverb), seed: Math.random() * 100 };
      snareLines.push(line);
      if (source === "audio") audio.snLine = line;
    }
    // BAIXO = COR: a nota vira o tom (grave quente → mais agudo frio), a força vira a
    // intensidade, e a cor volta ao branco no tempo do decay do baixo
    if (sh.m === 8 || (sh.m === 4 && note < 52)) {
      const hz = noteHz(note), u = clamp(Math.log(hz / 35) / Math.log(220 / 35), 0, 1);
      tint.h = (8 - u * 128 + 360) % 360;          // vermelho → magenta → roxo → azul (sem passar pelo verde)
      tint.amt = Math.max(tint.amt * tintNow(t), Math.pow(n01(vel), 0.8));
      tint.t0 = t;
      tint.dur = source === "audio" ? 0.9 : 0.25 + 1.6 * Math.pow(n01(tr.decay), 1.3);
    }
    if (sh.m === 5 && source !== "audio") setChord(((Math.round(note) % 12) + 12) % 12, n01(vel), 0.4 + 3 * Math.pow(n01(tr.decay), 1.3));
    if (sh.m === 2) {
      // hi-hat = risco na borda; anda uma posição por batida, em volta da tela (sentido horário)
      hatStep = (hatStep + 1) % 32;
      hatTicks.push({ born: t, v: n01(vel), pos: hatStep / 32, dur: source === "audio" ? 0.35 : 0.15 + 1.1 * Math.pow(n01(tr.decay), 1.5) });
    }
    // PROJETO 2 recebe os mesmos sons já separados (não muda nada na Sessão 1)
    const hitType = sh.m === 0 ? "kick" : (sh.m === 8 || (sh.m === 4 && note < 52)) ? "bass" : sh.m === 2 ? "hat" : (sh.m === 1 || sh.m === 3) ? "snare" : sh.m === 5 ? "chord" : null;
    // do Áudio só vai o que saiu dos detectores próprios (kick/baixo, caixa; o hi-hat é confirmado à parte)
    if (source === "midi" || source === "pad") {
      // MIDI, Demo e teclas 1–6: pelo MOTOR FM — a MÁQUINA da pista (KICK, SNARE, METAL, PERC,
      // TONE, CHORD) decide o acontecimento, com os knobs daquela pista
      if (window.CyclesFM) window.CyclesFM.noteOn(trIndex, note, vel, source, extra.predicted || extra.step >= 0 || Number.isFinite(extra.at) ? { predicted: !!extra.predicted, step: extra.step, at: extra.at } : null);
      else { const role = roleOf(trIndex); if (role) emitP2(role, n01(vel), source); }
    } else if (hitType && (source !== "audio" || extra.p2)) emitP2(hitType, n01(vel), source);
    // TELA ZERADA: por enquanto só o kick tem imagem (o círculo). Cada instrumento
    // novo entra aqui, um de cada vez, com um significado definido.
    if (shapes.length > 600) shapes.splice(0, shapes.length - 600);
    flashPad(trIndex, vel);
    $("empty").hidden = true;
  }

  // posição normalizada (0..1): o pan define o x, a frequência define a altura
  function place(i, tr, ft) {
    return {
      x: clamp(0.5 + ((tr.pan - 64) / 64) * 0.3 + gauss() * 0.3, 0.04, 0.96),
      y: clamp(0.92 - ft * 0.84 + gauss() * 0.1, 0.05, 0.95),
    };
  }

  // ---------- banco de referências ----------
  // Pinturas (Van Gogh, Ismael Nery, acervo de fotos, e imagens que você
  // adiciona) viram "tinta": as pinceladas pegam a cor da obra no ponto da tela
  // por onde passam e seguem os contornos dela. A fidelidade decide o quanto a
  // obra aparece — na baixa, cada som pega um fragmento solto de outro lugar.
  const FID = {
    baixa: { mix: 0.55, jitter: 1, edge: 0.25 },
    media: { mix: 0.75, jitter: 0.18, edge: 0.45 },
    alta: { mix: 0.92, jitter: 0, edge: 0.7 },
  };
  const refs = { manifest: null, sets: {}, list: [], idx: 0, cur: null, loading: new Map() };

  async function loadManifest() {
    try {
      const r = await fetch("refs/refs.json", { cache: "no-cache" });
      refs.manifest = await r.json();
    } catch { refs.manifest = { sets: [] }; }
    refs.manifest.sets.push({ id: "minhas", name: "Minhas imagens", items: await userRefs() });
    renderRefOptions();
    await chooseRefSet(settings.ref, true);
  }

  function setItems(id) {
    const sets = refs.manifest ? refs.manifest.sets : [];
    if (id === "tudo") return sets.flatMap((s) => s.items.map((it) => ({ ...it, set: s.name })));
    const s = sets.find((x) => x.id === id);
    return s ? s.items.map((it) => ({ ...it, set: s.name })) : [];
  }

  async function chooseRefSet(id, quiet) {
    settings.ref = id; save();
    refs.list = id === "nenhuma" ? [] : shuffle(setItems(id));
    refs.idx = 0;
    refs.cur = null;
    if (refs.list.length) await showRef(0, quiet);
    renderRefGrid();
  }

  function shuffle(a) {
    for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  // carrega a obra numa tela pequena e guarda os pixels pra consultar a cor
  function loadRef(item) {
    if (refs.loading.has(item.src)) return refs.loading.get(item.src);
    const p = new Promise((res) => {
      const img = new Image();
      img.onload = () => {
        const k = 220 / Math.max(img.width, img.height);
        const w = Math.max(2, Math.round(img.width * k)), h = Math.max(2, Math.round(img.height * k));
        const c = document.createElement("canvas");
        c.width = w; c.height = h;
        const x = c.getContext("2d", { willReadFrequently: true });
        x.drawImage(img, 0, 0, w, h);
        const data = x.getImageData(0, 0, w, h).data;
        // versão "acesa" pra projetar no preto: óleo escuro e terroso some na projeção,
        // então sobe saturação e luz guardando a relação entre as cores
        const lit = new Uint8ClampedArray(data.length);
        for (let i = 0; i < data.length; i += 4) {
          const c = rgbToHsl([data[i], data[i + 1], data[i + 2]]);
          c.s = Math.min(100, c.s * 1.5 + 12);
          c.l = clamp(c.l * 0.75 + 30, 30, 82);
          const o = hslToRgb(c);
          lit[i] = o[0]; lit[i + 1] = o[1]; lit[i + 2] = o[2]; lit[i + 3] = 255;
        }
        // versões pequenas pra desenhar (o datamosh usa os pixels grandes de propósito)
        const litC = document.createElement("canvas");
        litC.width = w; litC.height = h;
        litC.getContext("2d").putImageData(new ImageData(lit, w, h), 0, 0);
        res({ ...item, w, h, data, lit, small: c, smallLit: litC });
      };
      img.onerror = () => res(null);
      img.src = item.src;
    });
    refs.loading.set(item.src, p);
    return p;
  }

  async function showRef(i, quiet) {
    if (!refs.list.length) return;
    refs.idx = ((i % refs.list.length) + refs.list.length) % refs.list.length;
    const item = refs.list[refs.idx];
    const r = await loadRef(item);
    if (r && refs.list[refs.idx] === item) refs.cur = r;
    loadRef(refs.list[(refs.idx + 1) % refs.list.length]); // já deixa a próxima pronta
    if (!quiet) hintOrToast(`${item.title}${item.artist ? " — " + item.artist : ""}`);
    markRefGrid();
  }
  const nextRef = (quiet = true) => advanceRef(quiet);
  function hintOrToast(msg) { show ? hint(msg, 2200) : toast(msg); }

  // cor da obra num ponto da tela (0..1), com recorte tipo "cover"
  function refPixel(nx, ny) {
    const r = refs.cur;
    if (!r) return null;
    const A = W / H, B = r.w / r.h;
    let u = nx, v = ny;
    if (A > B) v = 0.5 + (ny - 0.5) * (B / A);
    else u = 0.5 + (nx - 0.5) * (A / B);
    u = u - Math.floor(u); v = v - Math.floor(v); // fragmentos dão a volta
    const px = Math.min(r.w - 1, (u * r.w) | 0), py = Math.min(r.h - 1, (v * r.h) | 0);
    return { r, px, py, i: (py * r.w + px) * 4 };
  }
  function refRGB(nx, ny) {
    const p = refPixel(nx, ny);
    if (!p) return null;
    const d = pal().dark ? p.r.lit : p.r.data;
    return [d[p.i], d[p.i + 1], d[p.i + 2]];
  }
  function hslToRgb({ h, s, l }) {
    h = ((h % 360) + 360) % 360 / 360; s /= 100; l /= 100;
    const f = (n) => {
      const k = (n + h * 12) % 12;
      return 255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)));
    };
    return [f(0), f(8), f(4)];
  }
  function rgbToHsl([r, g, b]) {
    r /= 255; g /= 255; b /= 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
    let h = 0, s = 0;
    if (mx !== mn) {
      const d = mx - mn;
      s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
      h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
      h *= 60;
    }
    return { h, s: s * 100, l: l * 100 };
  }
  function mixRGB(a, b, m) { return [a[0] * m + b[0] * (1 - m), a[1] * m + b[1] * (1 - m), a[2] * m + b[2] * (1 - m)]; }
  const rgba = (c, a) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a.toFixed(3)})`;
  const fid = () => FID[settings.refFid] || FID.media;

  // cor de partida de um som: a obra naquele ponto, misturada com a cor do som
  function refBaseColor(x, y, ou, ov, soundColor) {
    const p = refRGB(x + ou, y + ov);
    if (!p) return soundColor;
    const c = rgbToHsl(mixRGB(p, hslToRgb(soundColor), fid().mix));
    if (pal().dark) c.l = Math.max(c.l, 38); // no fundo preto, nada some de tão escuro
    return c;
  }

  // ---- imagens suas (ficam só neste aparelho, no IndexedDB) ----
  function idb() {
    return new Promise((res, rej) => {
      const r = indexedDB.open("cycles-visual-refs", 1);
      r.onupgradeneeded = () => r.result.createObjectStore("img", { keyPath: "id" });
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
  }
  async function userRefs() {
    try {
      const db = await idb();
      const all = await new Promise((res) => {
        const q = db.transaction("img").objectStore("img").getAll();
        q.onsuccess = () => res(q.result || []);
        q.onerror = () => res([]);
      });
      return all.map((x) => ({ id: x.id, src: URL.createObjectURL(x.blob), title: x.name, artist: "Minhas imagens" }));
    } catch { return []; }
  }
  async function addUserImages(files) {
    // só imagens, e de tamanho razoável (um arquivo errado não pode entrar no banco e quebrar depois)
    const ok = files.filter((f) => /^image\//.test(f.type) && f.size <= 30e6);
    if (ok.length < files.length) toast(`${files.length - ok.length} arquivo(s) ignorado(s): não é imagem ou passa de 30 MB.`);
    if (!ok.length) return;
    files = ok;
    try {
      const db = await idb();
      for (const f of files) {
        const id = Date.now() + "-" + Math.random().toString(36).slice(2, 7);
        await new Promise((res, rej) => {
          const tx = db.transaction("img", "readwrite");
          tx.objectStore("img").put({ id, name: f.name.replace(/\.[^.]+$/, ""), blob: f });
          tx.oncomplete = res; tx.onerror = () => rej(tx.error);
        });
      }
      const mine = refs.manifest.sets.find((s) => s.id === "minhas");
      mine.items = await userRefs();
      toast(`${files.length} imagem(ns) adicionada(s) em "Minhas imagens".`);
      await chooseRefSet(settings.ref === "nenhuma" ? "minhas" : settings.ref, true);
      $("sel-ref").value = settings.ref;
    } catch (e) { toast("Não deu pra guardar as imagens: " + (e.message || e)); }
  }

  function renderRefOptions() {
    const sel = $("sel-ref");
    const sets = refs.manifest.sets.filter((s) => s.items.length || s.id === "minhas");
    sel.innerHTML = `<option value="nenhuma">Sem referência</option>` +
      sets.map((s) => `<option value="${esc(s.id)}">${esc(s.name)} (${s.items.length})</option>`).join("") +
      `<option value="tudo">Tudo misturado</option>`;
    if (![...sel.options].some((o) => o.value === settings.ref)) settings.ref = "tudo";
    sel.value = settings.ref;
  }
  function renderRefGrid() {
    const g = $("ref-grid");
    if (!g) return;
    g.innerHTML = refs.list.length
      ? refs.list.map((it, i) => `<button type="button" data-i="${i}" title="${esc(it.title)}${it.artist ? " — " + esc(it.artist) : ""}"><img loading="lazy" src="${esc(it.src)}" alt="${esc(it.title)}" /></button>`).join("")
      : `<p class="muted">Sem referência: as cores vêm só do som.</p>`;
    g.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => showRef(+b.dataset.i)));
    markRefGrid();
  }
  function markRefGrid() {
    const g = $("ref-grid");
    if (!g) return;
    [...g.children].forEach((b, i) => b.classList && b.classList.toggle("on", i === refs.idx));
    const it = refs.list[refs.idx];
    $("ref-now").textContent = it ? `Agora: ${it.title}${it.artist ? " — " + it.artist : ""}` : "";
  }

  // ---------- arte aleatória ao vivo ----------
  // Porte do gerador em Python (tools/random-art.py): uma árvore aleatória de
  // x, y, cor, sin, cos, +, −, × e ÷ (com piso no divisor). A árvore vira código
  // JS (uma expressão por canal de cor), avaliado pixel a pixel.
  function randomArtCanvas(seed, size = 160) {
    for (let tries = 0; tries < 40; tries++) {
      const R = rng(seed + tries * 7919);
      let nodes = 0;
      const build = (depth) => {
        if (++nodes > 500) throw 0; // árvore grande demais: tenta outra
        const opts = [];
        if (depth >= 2) opts.push("c", "x", "y");
        if (depth < 10) opts.push("sin", "cos", "add", "sub", "mul", "div");
        const f = opts[(R() * opts.length) | 0];
        if (f === "c") { const c = [R(), R(), R()]; return (ch) => c[ch].toFixed(4); }
        if (f === "x" || f === "y") return () => f;
        if (f === "sin" || f === "cos") { const a = build(depth + 1); return (ch) => `Math.${f}(${a(ch)})`; }
        const a = build(depth + 1), b = build(depth + 1);
        if (f === "div") return (ch) => `(${a(ch)})/Math.max(${b(ch)},0.001)`;
        const op = { add: "+", sub: "-", mul: "*" }[f];
        return (ch) => `(${a(ch)}${op}${b(ch)})`;
      };
      let tree;
      try { tree = build(0); } catch { continue; }
      // eslint-disable-next-line no-new-func
      const fn = [0, 1, 2].map((ch) => new Function("x", "y", "return " + tree(ch)));
      const c = document.createElement("canvas");
      c.width = c.height = size;
      const x2 = c.getContext("2d");
      const img = x2.createImageData(size, size);
      const d = img.data;
      let sum = 0, sum2 = 0, sat = 0;
      for (let py = 0; py < size; py++) {
        const y = py / (size - 1);
        for (let px = 0; px < size; px++) {
          const x = px / (size - 1), o = (py * size + px) * 4;
          let mx = 0, mn = 255;
          for (let ch = 0; ch < 3; ch++) {
            const v = fn[ch](x, y);
            const b = v > 0 ? (v < 1 ? Math.round(v * 255) : 255) : 0; // NaN e negativos viram 0, como o clip do numpy
            d[o + ch] = b; sum += b; sum2 += b * b;
            if (b > mx) mx = b; if (b < mn) mn = b;
          }
          d[o + 3] = 255;
          sat += mx - mn;
        }
      }
      const n = size * size * 3, mean = sum / n, std = Math.sqrt(Math.max(0, sum2 / n - mean * mean));
      if (std < 35 || sat / (size * size) / 255 < 0.22) continue; // chapada demais: tenta outra
      x2.putImageData(img, 0, 0);
      return c;
    }
    return null;
  }
  let artCount = 0;
  // cria uma imagem nova, põe como a próxima da fila e já usa
  async function newArtRef(quiet = true) {
    await new Promise((r) => setTimeout(r, 0));
    const c = randomArtCanvas((Math.random() * 1e9) | 0);
    if (!c) return;
    const item = { src: c.toDataURL("image/jpeg", 0.85), title: `Arte aleatória ao vivo ${++artCount}`, artist: "gerada agora" };
    if (!refs.list.length) { refs.list = [item]; refs.idx = -1; }
    else refs.list.splice(refs.idx + 1, 0, item);
    renderRefGrid();
    await showRef(refs.idx + 1, quiet);
  }
  const usesArt = () => settings.ref === "gerativas" || settings.ref === "tudo";
  // trocar de obra: no conjunto "Arte aleatória" sempre nasce uma nova; no "Tudo", de vez em quando
  function advanceRef(quiet = true) {
    if (settings.ref === "gerativas" || (settings.ref === "tudo" && Math.random() < 0.3)) return newArtRef(quiet);
    return showRef(refs.idx + 1, quiet);
  }

  // ---------- rampas (como o objeto `line` do Pure Data) ----------
  // um valor vai até o alvo em linha reta no tempo pedido, e pode emendar rampas
  function mkLine(v = 0) { return { a: v, b: v, t0: 0, d: 0, q: [] }; }
  function lineVal(L) {
    const t = now();
    for (;;) {
      const k = L.d > 0 ? (t - L.t0) / L.d : 1;
      if (k < 1) return L.a + (L.b - L.a) * k;
      if (!L.q.length) return L.b;
      const [to, ms] = L.q.shift();
      L.a = L.b; L.t0 += L.d; L.b = to; L.d = ms / 1000;
    }
  }
  function lineGo(L, segs) {
    L.a = lineVal(L);
    const [to, ms] = segs[0];
    L.b = to; L.t0 = now(); L.d = ms / 1000; L.q = segs.slice(1);
  }
  const punch = { s: mkLine(0) }; // clarão branco por cima (drop)

  // ---------- estilo 3D (WebGL; carrega three.js embutido só quando usado) ----------
  const gl3 = { loading: null, ok: false, tex: undefined };
  function load3D() {
    if (gl3.loading) return gl3.loading;
    const add = (src) => new Promise((ok, no) => {
      const s = document.createElement("script");
      s.src = src; s.onload = ok; s.onerror = () => no(new Error("não carregou " + src));
      document.head.appendChild(s);
    });
    gl3.loading = (window.THREE ? Promise.resolve() : add("js/vendor/three-r128.min.js"))
      .then(() => (window.Cycles3D ? null : add("js/cycles-3d.js?v=" + APP_VERSION)))
      .then(() => { window.Cycles3D.init($("gl")); gl3.ok = true; window.Cycles3D.resize(W, H); window.Cycles3D.setAct(story.act); });
    return gl3.loading;
  }
  function start3D() {
    load3D().catch((e) => {
      log("3D: " + (e && e.message));
      const em = $("empty");
      em.hidden = false;
      em.querySelector("h2").textContent = "Este aparelho não roda 3D (WebGL)";
      em.querySelector("p").textContent = "Abra no Chrome, no Edge ou no Safari atualizado.";
    });
  }

  // ---------- história ----------
  // A apresentação conta uma história em atos, que avança com a música:
  //   0 Gênese → 1 Despertar → 2 Terra → 3 Travessia → 4 Tempestade (clímax) → 5 Dissolução → (recomeça)
  // Com música de arquivo, a análise vira um roteiro: blocos de 8 compassos; os mais
  // intensos são Tempestade, o fim é Dissolução e o resto anda pra frente em ordem.
  // Ao vivo (Cycles/microfone), cada 16 compassos ou troca de pattern é um ato novo.
  const ACT_NAMES = ["Gênese", "Despertar", "Terra", "Travessia", "Tempestade", "Dissolução"];
  const story = { act: 0, lastAct: now(), lastShape: now() };
  function setAct(i, manual) {
    i = ((i % ACT_NAMES.length) + ACT_NAMES.length) % ACT_NAMES.length;
    const changed = i !== story.act;
    story.act = i;
    story.lastAct = story.lastShape = now();
    if (gl3.ok) window.Cycles3D.setAct(i);
    if (manual) hintOrToast("Ato: " + ACT_NAMES[i]);
    if (changed) log("ato: " + ACT_NAMES[i]);
  }
  const nextAct = (manual) => setAct(story.act + 1, manual);
  function storyShape() {
    if (!gl3.ok) return;
    window.Cycles3D.nextShape();
    story.lastShape = now();
  }
  // roteiro da música: um ato por bloco de 8 compassos (ou 16 s sem BPM)
  function buildPlan() {
    const tl = music.timeline, dur = music.duration || 0;
    if (!tl || !dur) return null;
    const blockLen = music.bpm ? (240 / music.bpm) * 8 : 16;
    const n = Math.max(1, Math.ceil(dur / blockLen));
    const energy = new Array(n).fill(0);
    const W8 = { kick: 1, snare: 1, clap: 1, hat: 0.3, bass: 0.6, fx: 1.5, accent: 1.2, chord: 0.4, lead: 0.4, vocal: 0.4 };
    for (const e of tl) { const b = Math.min(n - 1, Math.floor(e.t / blockLen)); energy[b] += (W8[e.v] || 0.3) * (e.vel / 127); }
    // intensidade de cada bloco entre o mais calmo (0) e o mais intenso (1) desta música
    const lo = Math.min(...energy), hi = Math.max(...energy), span = hi - lo || 1;
    const level = energy.map((e) => (e - lo) / span);
    const climax = level.map((l, b) => n > 1 && b > 0 && l >= 0.75);
    // fim calmo vira Dissolução (até ~15% finais da música)
    const outroMax = Math.max(1, Math.round(n * 0.15));
    const outro = new Array(n).fill(false);
    for (let b = n - 1; b > 0 && n - b <= outroMax && level[b] < 0.6; b--) outro[b] = true;
    const acts = new Array(n);
    const calm = [];
    for (let b = 0; b < n; b++) if (!climax[b] && !outro[b]) calm.push(b);
    // os blocos calmos andam pra frente na história: Gênese → Despertar → Terra → Travessia
    calm.forEach((b, k) => (acts[b] = Math.min(3, Math.floor((k / Math.max(1, calm.length)) * 4))));
    for (let b = 0; b < n; b++) {
      if (climax[b]) acts[b] = 4;
      else if (outro[b]) acts[b] = 5;
    }
    acts[0] = 0; // toda história começa na Gênese
    log("roteiro: " + acts.map((a) => ACT_NAMES[a]).join(" → "));
    return { blockLen, acts };
  }
  function frame3D(dt) {
    if (!gl3.ok) return;
    const t = now();
    const playing = music.el && !music.el.paused && music.plan;
    // ao vivo sem pulsação conhecida: um ato a cada ~40 s; forma nova a cada ~16 s
    if (!playing && !clock.running && t - story.lastAct > 40) nextAct();
    else if (t - story.lastShape > 16) storyShape();
    if (refs.cur !== gl3.tex) {
      gl3.tex = refs.cur;
      window.Cycles3D.setTexture(refs.cur ? (pal().dark ? refs.cur.smallLit : refs.cur.small) : null);
    }
    window.Cycles3D.frame(dt, settings.mode, motionK());
  }

  let lastDomText = "", frameErr = 0;
  // o laço de desenho nunca pode morrer: se algo der erro num quadro, registra e segue
  function frame() {
    requestAnimationFrame(frame);
    try { frameBody(); } catch (e) {
      if (frameErr++ < 3) { log("erro no desenho: " + (e && e.message)); console.error(e); }
    }
  }
  function frameBody() {
    const t = now();
    tickMusic();
    drawTimeline();
    if (window.CyclesFM) window.CyclesFM.tick(); // motor FM: interpolação, LFO, réplicas de delay/reverb
    analyseAudio();
    try { p2Listen(t); } catch (e) { if (frameErr++ < 3) console.error(e); } // nunca derruba a Sessão 1
    drawBands();
    tickDemo(t);

    shapes = shapes.filter((s) => t - s.born < s.life);
    // a Sessão 1 saiu das abas: com uma cena dos projetos aberta, o desenho dela não roda
    // (o motor — MIDI, áudio, música, demo — continua aqui em cima, e as cenas usam ele)
    if (p2On()) return;

    // energia de cada trilha → "mais alto agora"
    let dom = null, domE = 0;
    tracks.forEach((tr) => (tr.energy = 0));
    for (const s of shapes) {
      const k = clamp(1 - (t - s.born) / s.life, 0, 1);
      const e = n01(s.vel) * (s.r / 0.17) * k;
      tracks[s.tr].energy = Math.max(tracks[s.tr].energy, e);
      if (e > domE) { domE = e; dom = s; }
    }

    lctx.clearRect(0, 0, W, H);
    const dtF = clamp(t - (frameBody.last || t), 0, 0.05);
    frameBody.last = t;
    drawChordBg(t);
    drawKickRings(t);
    drawSnareLines(t);
    drawHatTicks(t);

    // clarão do drop por cima
    const sF = lineVal(punch.s);
    if (sF > 0.01) { lctx.fillStyle = `rgba(255,255,255,${(sF * 0.5).toFixed(3)})`; lctx.fillRect(0, 0, W, H); }

    // HUD
    const txt = dom && domE > 0.02
      ? `T${dom.tr + 1} ${MACHINES[dom.m]} · vel ${dom.vel} · ${dom.hz < 1000 ? Math.round(dom.hz) + " Hz" : (dom.hz / 1000).toFixed(1) + " kHz"} (${noteName(69 + 12 * Math.log2(dom.hz / 440))})`
      : "—";
    if (txt !== lastDomText) { $("hud-dom").textContent = txt; lastDomText = txt; }
    updatePads(dom);

  }

  // linha do tempo da análise (no ⚙): uma linha por instrumento e a agulha da música
  let tlTick = 0;
  function drawTimeline() {
    if (!$("sheet").hidden && ++portsTick % 30 === 0) renderPorts();
    const cv = $("timeline");
    if (!cv || $("sheet").hidden || !music.timeline || ++tlTick % 6) return;
    const rows = ["kick", "bass", "snare", "clap", "hat", "accent", "chord", "lead", "vocal", "fx"];
    const w = cv.clientWidth * DPR, h = cv.clientHeight * DPR;
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    const x = cv.getContext("2d");
    x.clearRect(0, 0, w, h);
    const rh = h / rows.length, lab = 62 * DPR, dur = music.duration || 1;
    x.font = `${10 * DPR}px system-ui, sans-serif`;
    x.textBaseline = "middle";
    rows.forEach((r, k) => {
      x.fillStyle = "rgba(255,255,255,.55)";
      x.fillText(VOICE_NAME[r], 0, rh * (k + 0.5));
      x.fillStyle = "rgba(255,255,255,.06)";
      x.fillRect(lab, rh * k + 1, w - lab, rh - 2);
    });
    const colors = ["#ff5a3c", "#9b6bff", "#ffb02e", "#ff8a3d", "#e8e44a", "#ffffff", "#3fb6ff", "#3fd68a", "#ff7ac8", "#bbbbbb"];
    for (const e of music.timeline) {
      const k = rows.indexOf(e.v);
      if (k < 0) continue;
      x.fillStyle = colors[k];
      x.fillRect(lab + (e.t / dur) * (w - lab), rh * k + 2, Math.max(1, DPR), rh - 4);
    }
    const ct = music.el ? musicTime() : 0;
    x.fillStyle = "#ff6a2b";
    x.fillRect(lab + (ct / dur) * (w - lab) - DPR, 0, 2 * DPR, h);
  }

  // ---------- tamanho do palco ----------
  function resize() {
    const rect = stage.getBoundingClientRect();
    // resolução: no máximo 1,5× e ~2 milhões de pixels (no projetor não se nota; no celular pesa muito)
    DPR = Math.min(window.devicePixelRatio || 1, 1.5);
    const px = rect.width * rect.height * DPR * DPR;
    if (px > 2.0e6) DPR *= Math.sqrt(2.0e6 / px);
    const nw = Math.max(1, Math.round(rect.width * DPR));
    const nh = Math.max(1, Math.round(rect.height * DPR));
    if (rec.mr) recRes(true);        // gravando e o palco mudou de tamanho: as cenas seguem a resolução do vídeo
    if (nw === W && nh === H) return;
    live.width = W = nw;
    live.height = H = nh;
    if (gl3.ok) window.Cycles3D.resize(W, H);
  }

  // ---------- kick: um círculo simples, 2D, que nasce no centro e abre ----------
  let kickRings = [];
  // ---------- snare/clap: uma linha horizontal que nasce no centro e abre pros lados ----------
  // FORÇA = COMPRIMENTO (contínuo): fraquinha é um risco curto, forte corta a tela inteira.
  let snareLines = [];
  function drawSnareLines(t) {
    const DUR = 0.5;
    snareLines = snareLines.filter((k) => t - k.born < DUR + 0.15 * k.rv);
    if (snareLines.length > 12) snareLines.splice(0, snareLines.length - 12);
    for (const k of snareLines) {
      const life = DUR + 0.15 * k.rv;
      const p = (t - k.born) / life;
      const e = 1 - Math.pow(1 - Math.min(1, (t - k.born) / DUR), 3);
      const half = (W / 2) * (0.02 + 0.98 * k.v) * e;
      // o ATAQUE é reto; só depois (2ª metade), se houver reverb, uma ondulação sutil
      const late = clamp((p - 0.35) / 0.65, 0, 1);
      const amp = H * 0.012 * k.rv * late;
      lctx.beginPath();
      if (amp < 0.3) {
        lctx.moveTo(W / 2 - half, H / 2);
        lctx.lineTo(W / 2 + half, H / 2);
      } else {
        const N = 64;
        for (let i = 0; i <= N; i++) {
          const u = i / N, x = W / 2 - half + 2 * half * u;
          const y = H / 2 + amp * Math.sin(Math.PI * u) * Math.sin(u * 9 + k.seed + t * 5);
          i ? lctx.lineTo(x, y) : lctx.moveTo(x, y);
        }
      }
      lctx.lineWidth = Math.max(1, 2.5 * DPR * (1 - p * 0.5));
      lctx.strokeStyle = ink(0.95 * Math.pow(1 - p, 1.6));
      lctx.stroke();
    }
  }

  // ---------- acorde: cor no fundo ----------
  // tom = nota principal do acorde no CÍRCULO DAS QUINTAS (acordes vizinhos, cores
  // vizinhas); intensidade = força, sempre escura pra não apagar as formas; a troca
  // de acorde desliza a cor e, sem acorde, o fundo volta ao preto no tempo do decay
  const bg = { h: 0, amt: 0, tgtH: 0, t0: -9, dur: 1, peak: 0 };
  function setChord(pc, v, dur) {
    const h = ((pc * 7) % 12) * 30;                 // C=0°, G=30°, D=60°… (quintas)
    bg.tgtH = h;
    if (bg.amt < 0.02) bg.h = h;
    bg.peak = Math.max(bg.peak * bgNow(now()), v);
    bg.t0 = now(); bg.dur = dur;
  }
  function bgNow(t) { return Math.max(0, 1 - (t - bg.t0) / bg.dur); }
  function drawChordBg(t) {
    bg.amt = bg.peak * Math.pow(bgNow(t), 1.3);
    if (bg.amt < 0.01) return;
    const d = ((((bg.tgtH - bg.h) % 360) + 540) % 360) - 180;
    bg.h = (bg.h + d * 0.06 + 360) % 360;           // desliza pro tom novo
    const [r, g, b] = hslToRgb({ h: bg.h, s: 70, l: 22 });
    const gr = lctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, Math.hypot(W, H) / 2);
    gr.addColorStop(0, `rgba(${r | 0},${g | 0},${b | 0},${(0.6 * bg.amt).toFixed(3)})`);
    gr.addColorStop(1, `rgba(${r | 0},${g | 0},${b | 0},${(0.22 * bg.amt).toFixed(3)})`);
    lctx.fillStyle = gr;
    lctx.fillRect(0, 0, W, H);
  }

  // ---------- cor do baixo: pinta tudo o que está na tela ----------
  const tint = { h: 0, amt: 0, t0: -9, dur: 1 };
  function tintNow(t) { return Math.max(0, 1 - (t - tint.t0) / tint.dur); }
  // tinta das formas: branco misturado com a cor do baixo do momento
  function ink(alpha) {
    const a = tint.amt * Math.pow(tintNow(now()), 1.2);
    if (a < 0.01) return `rgba(255,255,255,${alpha.toFixed(3)})`;
    const [r, g, bb] = hslToRgb({ h: tint.h, s: 95, l: 58 });
    const m = (w, c) => Math.round(w * (1 - a) + c * a);
    return `rgba(${m(255, r)},${m(255, g)},${m(255, bb)},${alpha.toFixed(3)})`;
  }

  // ---------- hi-hat: riscos curtos nas bordas, que andam em volta da tela ----------
  // FORÇA = COMPRIMENTO do risco (contínuo) · DECAY = quanto tempo ele fica
  let hatTicks = [], hatStep = -1;
  function borderPoint(u) {
    // u de 0 a 1 percorre a borda no sentido horário, começando no meio de cima
    const per = 2 * (W + H);
    let d = ((u * per + W / 2) % per + per) % per;
    if (d < W) return { x: d, y: 0, nx: 0, ny: 1 };
    d -= W; if (d < H) return { x: W, y: d, nx: -1, ny: 0 };
    d -= H; if (d < W) return { x: W - d, y: H, nx: 0, ny: -1 };
    d -= W; return { x: 0, y: H - d, nx: 1, ny: 0 };
  }
  function drawHatTicks(t) {
    hatTicks = hatTicks.filter((k) => t - k.born < k.dur);
    if (hatTicks.length > 40) hatTicks.splice(0, hatTicks.length - 40);
    const md = Math.min(W, H);
    for (const k of hatTicks) {
      const p = (t - k.born) / k.dur;
      // acento = o risco CRESCE: curva forte, o hat normal é curto e o acentuado entra fundo na tela
      const len = md * (0.01 + 0.3 * Math.pow(k.v, 2.2)) * (1 - Math.pow(1 - Math.min(1, (t - k.born) / 0.08), 2));
      const b = borderPoint(k.pos), m = 6 * DPR; // um respiro da borda
      lctx.beginPath();
      lctx.moveTo(b.x + b.nx * m, b.y + b.ny * m);
      lctx.lineTo(b.x + b.nx * (m + len), b.y + b.ny * (m + len));
      lctx.lineWidth = Math.max(1, 2.5 * DPR);
      lctx.strokeStyle = ink(0.95 * Math.pow(1 - p, 1.4));
      lctx.stroke();
    }
  }

  function drawKickRings(t) {
    const DUR = 0.65, md = Math.min(W, H);
    kickRings = kickRings.filter((k) => t - k.born < DUR);
    if (kickRings.length > 12) kickRings.splice(0, kickRings.length - 12);
    for (const k of kickRings) {
      const p = (t - k.born) / DUR;
      const e = 1 - Math.pow(1 - p, 3);                       // nasce rápido, desacelera
      // FORÇA DO KICK = TAMANHO: fraquinho abre ~3% da tela, forte até ~48%.
      // Espessura e brilho são iguais pra qualquer força: só o tamanho fala.
      const rMax = 0.03 + 0.45 * k.v; // linear: cada nuance de força muda o tamanho
      const r = md * (0.01 + rMax * e);
      lctx.beginPath();
      lctx.arc(W / 2, H / 2, r, 0, Math.PI * 2);
      lctx.lineWidth = Math.max(1, 2.5 * DPR * (1 - p * 0.5));
      lctx.strokeStyle = ink(0.95 * Math.pow(1 - p, 1.6));
      lctx.stroke();
    }
  }

  function clearCanvas() {
    kickRings = [];
    snareLines = [];
    hatTicks = []; hatStep = -1;
    bg.peak = 0; bg.amt = 0;
    shapes = [];
    if (gl3.ok) window.Cycles3D.clear();
    lctx.clearRect(0, 0, W, H);
  }

  // ---------- salvar imagem ----------
  // (na resolução real da tela, a mesma da imagem que está aparecendo; no Projeto 2 salva a escada)
  function saveImage() {
    const pc = p2Canvas(), p2 = !!pc;
    const cena = p2 && window.CyclesCena ? window.CyclesCena() : null;
    const snap = cena && cena.snapshot ? cena.snapshot() : null; // junção no meio da travessia: os dois mundos e a janela
    const src = snap || pc || live;
    if (!src.width || !src.height) return toast("Nada pra salvar ainda.");
    const out = document.createElement("canvas");
    out.width = src.width; out.height = src.height;
    const o = out.getContext("2d");
    o.fillStyle = "#000";
    o.fillRect(0, 0, out.width, out.height);
    o.drawImage(src, 0, 0); // o círculo do kick fica por cima
    out.toBlob((blob) => {
      if (!blob) return toast("Não consegui gerar a imagem.");
      const url = URL.createObjectURL(blob);
      const d = new Date();
      const p = (n) => String(n).padStart(2, "0");
      const name = `${snap ? (cena.names || ["travessia"]).join("-") : p2 ? ({ canvas3: "orbital", canvas4: "microcosmos", canvas5: "impossible-city", canvas6: "magnetic-ballet", canvas7: "beno-festa-la-em-cima", canvas8: "portais-do-infinito", canvas9: "tear-infinito", canvas10: "modulador", canvas11: "ballet-triadico", canvas12: "ponto-e-linha", canvas13: "homenagem-ao-quadrado", canvas15: "blocos", canvas16: "circulo-cromatico", canvas17: "jogo-de-luzes", canvas18: "constelacoes", canvas19: "escada-bauhaus", canvas20: "pavilhao", canvas21: "catedral", canvas22: "tubos", canvas23: "jardim-klee" }[pc.id] || "cena") : "cycles"}-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}.png`;
      const a = document.createElement("a");
      a.href = url; a.download = name;
      document.body.appendChild(a); a.click(); a.remove();
      // miniatura na galeria (só nesta sessão)
      const g = $("gallery");
      const link = document.createElement("a");
      link.href = url; link.download = name; link.title = name;
      const img = new Image(); img.src = url; img.alt = name;
      link.appendChild(img);
      g.prepend(link);
      g.hidden = false;
      // a galeria guarda as últimas 24 (as mais antigas liberam a memória)
      while (g.children.length > 24) { const old = g.lastElementChild; URL.revokeObjectURL(old.href); old.remove(); }
      toast("Imagem salva: " + name);
    }, "image/png");
  }

  // ---------- MIDI ----------
  // Escuta TODAS as entradas ao mesmo tempo (padrão): o Cycles pode aparecer com
  // outro nome, atrás de uma interface ou de uma porta virtual. Cada porta é aberta
  // explicitamente: no Windows um aparelho MIDI só pode estar aberto em UM programa
  // por vez — se o Ableton estiver com o Cycles, a porta falha e o app avisa.
  let midi = null;
  const clock = { running: false, ticks: 0, step: 0, times: [], bpm: 0, tickT: -9, qTp: null, stopped: false };
  let learning = null;
  const monitorLines = [];
  // ---------- medidor de sync (Pattern Scan, etapa 1): o quanto as notas batem com a grade do MIDI Clock ----------
  // Só mede (não muda nada no visual): pra cada pista, o desvio de cada nota em relação ao passo de 1/16 do
  // clock (pelo horário em que a mensagem chegou ao computador), o tremor do próprio clock, o atraso entre a
  // mensagem chegar e o app tratá-la, o atraso até o próximo quadro desenhado, notas duplicadas e em quais
  // passos (1–16) cada pista está tocando.
  const SYNC_N = 64;
  const syncNew = () => ({ since: now(), tickDt: [], lastTick: -1, stepT: -1, stepN: -1, tr: Array.from({ length: 6 }, () => ({ n: 0, off: [], inD: [], fr: [], dup: 0, lastT: -9, steps: new Uint16Array(64), offGrid: 0 })) });
  let sync = syncNew();
  const pushN = (a, v) => { a.push(v); if (a.length > SYNC_N) a.shift(); };
  function syncTick(ts, ticks) {
    if (sync.lastTick > 0) { const dt = (ts - sync.lastTick) * 1000; if (dt > 0 && dt < 200) pushN(sync.tickDt, dt); }
    sync.lastTick = ts;
    if (ticks >= 0 && ticks % 6 === 0) { sync.stepT = ts; sync.stepN = ticks / 6; }
  }
  function syncNote(tr, ts, t) {
    const S = sync.tr[tr]; if (!S) return;
    S.n++;
    if (t - S.lastT < 0.03) S.dup++;                                   // duas notas da mesma pista em menos de 30 ms
    S.lastT = t;
    pushN(S.inD, Math.max(0, (t - ts) * 1000));                        // mensagem chegou → app tratou
    const fr0 = performance.now(); requestAnimationFrame(() => pushN(S.fr, performance.now() - fr0));   // app tratou → próximo quadro
    if (clock.bpm && clock.running && sync.stepT > 0 && ts - sync.stepT < 2) {
      const p16 = 60 / clock.bpm / 4, d = ts - sync.stepT, k = Math.round(d / p16), off = (d - k * p16) * 1000;
      if (Math.abs(off) > p16 * 1000 * 0.35) S.offGrid++;              // longe de qualquer passo (nota fora da grade, ou o clock parado)
      else { pushN(S.off, off); S.steps[(((sync.stepN + k) % 64) + 64) % 64]++; }
    }
  }
  const avg = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : NaN);
  const sdev = (a) => { if (a.length < 2) return NaN; const m = avg(a); return Math.sqrt(a.reduce((x, y) => x + (y - m) * (y - m), 0) / (a.length - 1)); };
  const f1 = (x, plus) => (Number.isFinite(x) ? (plus && x >= 0 ? "+" : "") + x.toFixed(1) : "—");
  function renderSync() {
    const el = $("sync-meter"); if (!el) return;
    const td = sync.tickDt, bpm = clock.bpm, p16 = bpm ? 60000 / bpm / 4 : 0;
    const head = `SYNC · ${bpm ? bpm.toFixed(1) + " BPM · 1/16 = " + p16.toFixed(0) + " ms" : "sem MIDI Clock (ligue o CLOCK OUT no Cycles e dê play)"}`
      + (td.length > 8 ? ` · tremor do clock ±${f1(sdev(td))} ms` : "") + ` · medindo há ${Math.round(now() - sync.since)} s`;
    const rows = sync.tr.map((S, i) => {
      if (!S.n) return null;
      const off = S.off, m = avg(off), sd = sdev(off), worst = off.length ? Math.max(...off.map(Math.abs)) : NaN;
      let grid = ""; for (let k = 0; k < 16; k++) { let c = 0; for (let b = k; b < 64; b += 16) c += S.steps[b]; grid += c ? "●" : "·"; if (k % 4 === 3 && k < 15) grid += " "; }
      return `T${i + 1} ${String(S.n).padStart(5)} ${off.length ? `${f1(m, true).padStart(6)} ±${f1(sd).padStart(4)} ${f1(worst).padStart(5)}` : "     —            "} ${f1(avg(S.inD)).padStart(7)} ${f1(avg(S.fr)).padStart(6)} ${String(S.dup).padStart(5)}  ${grid}${S.offGrid ? "  (" + S.offGrid + " fora da grade)" : ""}`;
    }).filter(Boolean);
    el.textContent = head + "\n" + (rows.length ? "pista notas  desvio ±tremor  pior chegada quadro dupl.  passos 1–16   (ms)\n" + rows.join("\n") : "Nenhuma nota ainda. Dê play no Cycles.");
  }
  const ports = new Map(); // id → { input, status: "ok" | "ocupada" | "desligada", last: 0, count: 0 }
  const outBusy = new Set(); // saídas que não abriram (ocupadas por outro programa): o computador não manda por elas
  const isWindows = /Windows/i.test(navigator.userAgent);

  let connecting = null; // um pedido de acesso por vez (o clique em Conectar e a troca de sessão podem chegar juntos)
  function connectMidi() {
    if (!connecting) connecting = connectMidiNow().finally(() => { connecting = null; });
    return connecting;
  }
  async function connectMidiNow() {
    if (!navigator.requestMIDIAccess) {
      toast("Este navegador não tem MIDI. Use o Chrome ou o Edge no computador (no Safari/iPhone não existe).");
      setPill("st-midi", "Sem MIDI neste navegador", "warn");
      return false;
    }
    try {
      midi = await navigator.requestMIDIAccess({ sysex: false });
    } catch (err) {
      setPill("st-midi", "MIDI bloqueado", "warn");
      toast("O navegador bloqueou o MIDI. Clique no cadeado ao lado do endereço → MIDI → Permitir, e recarregue.");
      log("acesso ao MIDI negado: " + (err.message || err));
      return false;
    }
    midi.onstatechange = () => refreshInputs();
    await refreshInputs(true);
    return true;
  }

  async function refreshInputs(first) {
    if (!midi) return;
    const inputs = [...midi.inputs.values()];
    const sel = $("sel-input");
    const prev = settings.inputId || "todas";
    sel.innerHTML = '<option value="todas">Todas as entradas (recomendado)</option>' +
      inputs.map((i) => `<option value="${esc(i.id)}">${esc(i.name || "Entrada MIDI")}</option>`).join("");
    sel.value = inputs.some((i) => i.id === prev) ? prev : "todas";
    settings.inputId = sel.value;
    save();
    // fecha o que não é pra escutar, abre o que é
    for (const i of inputs) {
      const want = sel.value === "todas" || sel.value === i.id;
      const p = ports.get(i.id) || { input: i, status: "desligada", last: 0, count: 0 };
      p.input = i;
      ports.set(i.id, p);
      if (!want) { i.onmidimessage = null; p.status = "desligada"; continue; }
      i.onmidimessage = (e) => { p.last = now(); p.count++; if (p.status !== "ok") p.status = "ok"; onMidi(e, i); };
      try {
        await i.open();
        p.status = i.connection === "open" ? "ok" : "ocupada";
      } catch (err) {
        p.status = "ocupada";
        log(`porta "${i.name}" não abriu: ${err.name || ""} ${err.message || err}`);
      }
    }
    for (const id of [...ports.keys()]) if (!inputs.some((i) => i.id === id)) ports.delete(id);
    // as saídas também: abrir agora diz se o computador consegue mandar pro Cycles (no Windows, outro
    // programa com a porta aberta — o Ableton — impede)
    outBusy.clear();
    for (const o of midi.outputs ? midi.outputs.values() : []) {
      if (o.state === "disconnected" || !o.open) continue;
      try { await o.open(); } catch (err) { outBusy.add(o.id); log(`saída "${o.name}" não abriu: ${err.name || ""} ${err.message || err}`); }
    }
    renderPorts();
    const open = [...ports.values()].filter((p) => p.status === "ok");
    const busy = [...ports.values()].filter((p) => p.status === "ocupada");
    $("btn-midi").textContent = open.length ? "MIDI ✓" : "Conectar MIDI";
    if (!inputs.length) {
      setPill("st-midi", "Nenhum aparelho MIDI", "warn");
      if (first) toast("Nenhuma entrada MIDI. Ligue o Cycles por USB (cabo de dados) e confira o MIDI dele.");
    } else if (!open.length && busy.length) {
      setPill("st-midi", "MIDI ocupado por outro programa", "warn");
      toast(isWindows
        ? "O Cycles está ocupado por outro programa (Ableton?). No Windows só um programa por vez abre o aparelho — veja o ⚙ → Entrada MIDI."
        : "A porta MIDI está ocupada por outro programa. Feche-o ou veja o ⚙ → Entrada MIDI.");
    } else {
      const cyc = open.find((p) => /cycles|elektron/i.test(p.input.name || ""));
      setPill("st-midi", cyc ? "MIDI: " + cyc.input.name : `MIDI: ${open.length} entrada(s)`, "on");
      if (first && !cyc) toast("Escutando todas as entradas MIDI. Dê play no Cycles e veja no ⚙ qual porta recebe.");
    }
  }

  function selectInput(id) {
    settings.inputId = id || "todas";
    save();
    refreshInputs();
  }

  // lista das portas no ⚙, com o estado de cada uma (e se está recebendo agora)
  let portsTick = 0;
  // ---------- sessões ↔ patterns: Program Change de SAÍDA ----------
  // Sessão N do app = pattern N do Cycles: A01–A09 = Program Change 0–8 (manual OS 1.13, 7.5 e 12.3:
  // o Cycles só obedece com SETTINGS > MIDI > SYNC > PCH IN ligado, no canal PCH IN de MIDI > IN CHAN, e com
  // MIDI > PORTS > INP FROM = USB ou M+U).
  // Tocando, o Cycles enfileira o pattern novo e troca no fim do pattern atual; com PCH OUT ligado ele
  // avisa (manda o Program Change de volta) quando troca de verdade.
  const pcLog = { sentT: -9, sentN: -1, echoT: -9, inT: -9, inN: -1, inCh: 0, inCount: 0 };
  const patName = (n) => (n >= 0 && n < 96 ? "ABCDEF"[Math.floor(n / 16)] + String((n % 16) + 1).padStart(2, "0") : "#" + n); // 0–95 = A01–F16
  const isCyc = (o) => /cycles|elektron/i.test(o.name || "");
  function pcOutputs() {
    if (!midi || !midi.outputs) return [];
    const outs = [...midi.outputs.values()].filter((o) => o.state !== "disconnected");
    const cyc = outs.filter(isCyc);
    return cyc.length ? cyc : outs; // o Cycles, se estiver na lista; senão todas as saídas
  }
  // por que o pedido não saiu: na tela (fora da tela cheia), no Monitor MIDI e no ⚙
  function pcFail(n, why, story) {
    const again = why === pcLog.fail && now() - pcLog.failT < 20; // a travessia repete: não insistir no mesmo aviso
    pcLog.failT = now(); pcLog.fail = why;
    log(`program change ${n} (pattern ${patName(n)}) NÃO saiu: ${why}`);
    if (!show && !(story && again)) toast(`${story ? "A história atravessou" : "A sessão trocou"}, mas o Cycles não: ${why}`);
    renderPcStatus();
  }
  function sendProgram(n, story) {
    if (!Number.isInteger(n) || n < 0 || n > 95) return 0;
    if (settings.pcSend === false) { // desligado de propósito: avisa uma vez só
      if (!pcLog.offWarned) { pcLog.offWarned = true; pcFail(n, "“Trocar o pattern do Cycles quando eu trocar de sessão” está desligado no ⚙.", story); }
      return 0;
    }
    if (!midi) {   // sem MIDI (Demo, áudio): avisa na tela uma vez só; a travessia automática nem avisa
      if (story || pcLog.noMidiWarned) { log(`program change ${n} (pattern ${patName(n)}) não saiu: MIDI não conectado`); return 0; }
      pcLog.noMidiWarned = true; pcFail(n, "o MIDI não está conectado. Toque em Conectar MIDI."); return 0;
    }
    const outs = pcOutputs();
    if (!outs.length) { pcFail(n, "o computador não acha nenhuma saída MIDI. Confira o cabo USB do Cycles.", story); return 0; }
    const chs = settings.pcCh >= 1 && settings.pcCh <= 16 ? [settings.pcCh] : Array.from({ length: 16 }, (_, i) => i + 1);
    let ok = 0, bad = "";
    for (const o of outs) {
      if (outBusy.has(o.id)) { // tenta abrir de novo (o outro programa pode ter soltado) — vale pro próximo pedido
        bad = o.name || "saída MIDI";
        if (o.open) o.open().then(() => { outBusy.delete(o.id); renderPcStatus(); }).catch(() => {});
        continue;
      }
      try { for (const c of chs) o.send([0xc0 | (c - 1), n]); ok++; } catch (err) { bad = o.name || "saída MIDI"; log(`saída "${o.name}" falhou: ${err.message || err}`); }
    }
    if (!ok) {
      pcFail(n, `a saída "${bad}" não abriu${isWindows ? " — outro programa (o Ableton?) está com ela; feche-o ou desligue o Cycles nele" : ""}.`, story);
      return 0;
    }
    pcLog.sentT = now(); pcLog.sentN = n; pcLog.fail = "";
    if (window.CyclesScan) window.CyclesScan.queuePattern(patName(n));
    log(`→ program change ${n} (pattern ${patName(n)}) ${chs.length > 1 ? "em todos os canais" : "no canal " + chs[0]} → ${outs.map((o) => o.name || "saída").join(", ")}`);
    const names = outs.filter((o) => !outBusy.has(o.id)).map((o) => o.name || "saída MIDI").join(", ");
    if (!show) toast(outs.some(isCyc)
      ? `${story ? "Travessia" : "Computador"} → ${names}: pattern ${patName(n)}. Tocando, o número pisca na tela do Cycles até entrar.`
      : `O Cycles não aparece nas saídas MIDI do computador: o pattern ${patName(n)} foi pra "${names}". Confira o cabo USB do Cycles.`);
    renderPcStatus();
    return ok;
  }
  function renderPcStatus() {
    const el = $("pc-status");
    if (!el) return;
    if (!midi) { el.textContent = "Conecte o MIDI pra mandar e receber a troca de pattern."; return; }
    const outs = pcOutputs(), t = now();
    const notes = t - lastMidiNote < 5 ? "As notas do Cycles estão chegando." : "Nenhuma nota do Cycles chegou nos últimos segundos (dê play nele).";
    const got = pcLog.inT > 0
      ? `Do Cycles: chegou o pattern ${patName(pcLog.inN)} (canal ${pcLog.inCh}) há ${Math.round(t - pcLog.inT)} s — ${pcLog.inCount} troca(s) recebida(s).`
      : "Do Cycles: NENHUMA troca de pattern chegou ainda. Se você trocou o pattern no Cycles e nada apareceu aqui, ele não está mandando o aviso: "
        + "ligue PCH OUT (SETTINGS → MIDI → SYNC, 4/4), em MIDI → OUT CHAN ponha o PCH OUT num número (não OFF), e em MIDI → PORTS confira OUT TO = USB ou M+U.";
    el.textContent = got + " " + notes + " "
      + (outs.length ? "Pro Cycles: saída " + outs.map((o) => (o.name || "saída MIDI") + (outBusy.has(o.id) ? " (OCUPADA por outro programa — o computador não consegue mandar)" : "")).join(", ")
        : "Pro Cycles: nenhuma saída MIDI (o app não consegue trocar o pattern dele).")
      + (pcLog.fail ? " · o último pedido não saiu: " + pcLog.fail : "")
      + (pcLog.echoT > 0 ? " · o Cycles confirma as trocas." : pcLog.sentT > 0 ? " · último pedido: " + patName(pcLog.sentN) + "." : "");
  }
  window.CyclesMIDI = {
    sendProgram, patName,
    connected: () => !!midi,
    connect: connectMidi,                                        // pede o acesso (a troca de sessão conecta sozinha)
    note: (msg) => { if (!show) toast(msg); },
    outputs: () => pcOutputs().map((o) => o.name || "saída MIDI"),
    playing: () => !!(clock.running && now() - clock.tickT < 1), // o clock do Cycles está chegando agora
    echoSeen: () => pcLog.echoT > 0,                             // ele já confirmou alguma troca (PCH OUT ligado)
    opts: () => ({ send: settings.pcSend !== false, recv: settings.pcRecv !== false, ch: settings.pcCh || 0, wait: settings.pcWait !== false,
      b: { ...settings.pcB } }),
  };

  function renderPorts() {
    renderPcStatus();
    const box = $("midi-ports");
    if (!box) return;
    if (!midi) { box.innerHTML = `<p class="muted">Toque em <b>Conectar MIDI</b>.</p>`; return; }
    if (!ports.size) { box.innerHTML = `<p class="muted">Nenhuma entrada MIDI encontrada.</p>`; return; }
    const t = now();
    box.innerHTML = [...ports.values()].map((p) => {
      const rec = t - p.last < 1.5;
      const st = p.status === "ocupada" ? `<b class="bad">ocupada por outro programa</b>`
        : p.status === "desligada" ? `<span class="muted">não escutando</span>`
        : rec ? `<b class="good">recebendo ●</b>` : p.count ? `ok · ${p.count} mensagens` : `aberta · esperando`;
      return `<div class="port"><span>${esc(p.input.name || "Entrada MIDI")}</span>${st}</div>`;
    }).join("") + ([...ports.values()].some((p) => p.status === "ocupada") ? `
      <p class="muted">${isWindows
        ? `No Windows, um aparelho MIDI só pode estar aberto em <b>um programa por vez</b>. Pra usar com o Ableton aberto:
           (1) no Ableton, <i>Preferências → Link, Tempo & MIDI</i>, desligue <b>Track/Sync/Remote</b> da entrada do Cycles; ou
           (2) instale o <b>loopMIDI</b> (gratuito), crie uma porta, e no Ableton mande o MIDI do Cycles pra ela (uma faixa MIDI com
           entrada = Cycles, monitor = In, saída = loopMIDI) — o app escuta a porta do loopMIDI. Ou feche o Ableton e recarregue.`
        : `Feche o outro programa que está usando a porta e recarregue a página.`}</p>` : "");
  }

  // escutando TODAS as entradas, o mesmo Cycles pode chegar por duas (direto e por uma porta
  // virtual/interface): o clock contaria em dobro (andamento e tempos errados) e cada nota viraria duas
  const midiSeen = new Map();
  const lastReal = Array.from({ length: 6 }, () => ({ n: -1, t: -9 }));
  let clockWarned = false, noClockSince = 0;   // a última nota real de cada pista (pra descartar duplicata)
  // PATTERN SCAN: o ataque previsto entra pelo mesmo caminho da nota (Sessão 1, motor FM, cenas)
  if (window.CyclesScan) {
    window.CyclesScan.onFire((tr, note, vel, pos, at) => { if (demo.on) return; lastTrNote[tr] = now(); spawn(tr, note, vel, "midi", { predicted: true, step: pos, at }); });
    window.CyclesScan.onMiss((tr) => { if (window.CyclesFM) window.CyclesFM.noteOff(tr); });
  }
  function onMidi(e, port) {
    const d = e.data;
    const st = d[0];
    const pid = (port && port.id) || "?";
    if (st >= 0xf0) {
      if (st >= 0xf8 && st <= 0xfc) {
        const t = now();
        if (!clock.port || t - clock.portT > 1) clock.port = pid; // o clock vale de uma entrada só
        if (pid !== clock.port) return;
        clock.portT = t;
      }
      return onRealtime(st, e.timeStamp);
    }
    if ((st & 0xf0) === 0x90 && d[2] > 0) {
      const key = st + "," + d[1], t = now(), prev = midiSeen.get(key);
      if (prev && prev.p !== pid && t - prev.t < 0.01) return; // a mesma nota, ao mesmo tempo, por outra entrada
      midiSeen.set(key, { p: pid, t });
    }
    const type = st & 0xf0;
    const ch = (st & 0x0f) + 1;
    let tr = settings.channels.indexOf(ch);
    const mapped = tr >= 0;
    if (!mapped) tr = (ch - 1) % 6;

    if (type === 0x90 && d[2] > 0) {
      const t0 = now(), ts = Number.isFinite(e.timeStamp) && e.timeStamp > 0 && Math.abs(e.timeStamp / 1000 - t0) < 0.2 ? e.timeStamp / 1000 : t0;
      syncNote(tr, ts, t0);
      const dupe = lastReal[tr].n === d[1] && ts - lastReal[tr].t < 0.012;   // a mesma nota de novo em < 12 ms: duplicada
      lastReal[tr].n = d[1]; lastReal[tr].t = ts;
      // PATTERN SCAN: se o ataque já foi desenhado pela previsão, a nota real só confirma (não dispara de novo)
      const verdict = dupe ? "duplicada" : window.CyclesScan ? window.CyclesScan.note(tr, ts, d[1], d[2]) : "livre";
      lastMidiNote = now();
      lastTrNote[tr] = lastMidiNote;
      noteStep(tr);
      if (demo.on) stopDemo();
      const pos = window.CyclesScan ? window.CyclesScan.posAt(ts, tr) : -1;   // o passo da nota (pelo clock; sem ele, pelo ritmo da pista)
      if (verdict === "livre") spawn(tr, d[1], d[2], "midi", pos >= 0 ? { step: pos, at: ts } : { at: ts });   // com o passo (ex.: o trig 14 do acorde) e a hora da nota
      // notas chegando sem o MIDI Clock: avisa uma vez (sem ele não dá pra saber onde o pattern está)
      if (!clockWarned && now() - clock.tickT > 3 && (noClockSince ||= now()) && now() - noClockSince > 4) { clockWarned = true; if (!show) toast("As notas do Cycles estão chegando, mas o MIDI Clock não. No Cycles: [SETTINGS] → MIDI → SYNC → CLK OUT = ON."); log("aviso: notas sem MIDI Clock (ligue CLK OUT no Cycles)"); }
      const fmT = window.CyclesFM && window.CyclesFM.tracks[tr];
      log(`ch${ch} nota ${noteName(d[1])} (${d[1]}) vel ${d[2]} → T${tr + 1}${mapped ? "" : " (canal sem trilha)"}${fmT ? " → " + window.CyclesFM.MACHINES[fmT.raw.machine] : ""}${pos >= 0 ? " · passo " + (pos + 1) : ""}${verdict === "consumido" ? " · previsto ✓" : verdict === "duplicada" ? " · duplicada (ignorada)" : ""}`);
    } else if (type === 0x80 || (type === 0x90 && d[2] === 0)) {
      if (window.CyclesFM) window.CyclesFM.noteOff(tr); // TRIG LENGTH: a forma se sustenta enquanto a nota dura
    } else if (type === 0xb0) {
      const num = d[1], val = d[2];
      if (learning) {
        settings.cc[learning] = num;
        save();
        toast(`${labelOf(learning)} = CC ${num}`);
        learning = null;
        renderCcGrid();
      }
      const param = Object.keys(settings.cc).find((k) => settings.cc[k] === num);
      if (param) setParam(tr, param, val);
      const fm = window.CyclesFM, fmKey = fm ? fm.TRACK_CC[num] || fm.FX_CC[num] : null;
      if (fm) fm.cc(tr, num, val);
      log(`ch${ch} CC ${num} = ${val}${fmKey ? " → " + (fm.FX_CC[num] ? "FX " : "T" + (tr + 1) + " ") + fmKey : param ? " → T" + (tr + 1) + " " + labelOf(param) : ""}`);
    } else if (type === 0xc0) {
      const echo = d[1] === pcLog.sentN && now() - pcLog.sentT < 30; // o Cycles confirmando o pattern que o app pediu
      if (echo) pcLog.echoT = now();
      pcLog.inT = now(); pcLog.inN = d[1]; pcLog.inCh = ch; pcLog.inCount++;
      // aviso na tela (fora da tela cheia): o que chegou e o que o app fez com isso
      if (!show) toast(echo ? `✓ O Cycles entrou no pattern ${patName(d[1])}${d[1] <= 15 ? " (Sessão " + (d[1] + 1) + ")" : ""}`
        : settings.pcRecv === false ? `O Cycles mandou o pattern ${patName(d[1])}, mas "Trocar de sessão quando o Cycles trocar de pattern" está desligado no ⚙.`
        : d[1] <= 15 ? `Cycles: pattern ${patName(d[1])} → Sessão ${d[1] + 1}` : `Cycles: pattern ${patName(d[1])} — só A01 a A16 têm sessão (A01 = Sessão 1 … A16 = Sessão 16).`);
      renderPcStatus();
      log(`ch${ch} program change ${d[1]} (pattern ${patName(d[1])})${echo ? " — o Cycles confirmou" : ""}`);
      if (window.CyclesFM) window.CyclesFM.program(d[1]);
      if (window.CyclesScan) window.CyclesScan.setPattern(patName(d[1]));
      if (settings.refAuto !== false) nextRef();
      nextAct(); // pattern novo = ato novo
      // a sessão do app segue o pattern do Cycles (A01–A09 = Sessões 1–9)
      if (settings.pcRecv !== false) window.dispatchEvent(new CustomEvent("cycles:program", { detail: { program: d[1], ch, echo } }));
    }
  }

  function setParam(tr, param, val) {
    const t = tracks[tr];
    if (param === "machine") t.machine = val < 6 ? val : Math.min(5, Math.floor(val / (128 / 6)));
    else t[param] = val;
    renderPads();
  }

  function onRealtime(st, stamp) {
    const t = now();
    if (st === 0xf8) {
      clock.ticks++;
      // hora exata em que o tick chegou (o evento traz; se não trouxer, a hora de agora)
      const ts = Number.isFinite(stamp) && stamp > 0 && Math.abs(stamp / 1000 - t) < 0.2 ? stamp / 1000 : t;
      clock.tickT = ts;
      syncTick(ts, clock.ticks);
      if (window.CyclesScan) window.CyclesScan.tick(ts, clock.ticks);
      if (clock.ticks % 24 === 0) { clock.quarterT = t; clock.qTp = ts; } // onde caiu o último tempo (semínima)
      if (clock.ticks % 6 === 0) {
        clock.step++;
        if (clock.step % 256 === 0 && settings.refAuto !== false) nextRef(); // a cada 16 compassos
        if (clock.step % 256 === 0) nextAct(); else if (clock.step % 64 === 0) storyShape(); // ato a cada 16 compassos, forma a cada 4
      }
      if (window.CyclesFM && clock.synced && clock.ticks % 6 === 0) window.CyclesFM.transport("tick", clock.ticks);
      clock.times.push(t);
      if (clock.times.length > 49) clock.times.shift();
      if (clock.times.length >= 25 && clock.ticks % 24 === 0) {
        const n = clock.times.length - 1;
        const bpm = 60 / (((clock.times[n] - clock.times[0]) / n) * 24);
        if (isFinite(bpm) && bpm > 20 && bpm < 400) {
          clock.bpm = bpm;
          if (window.CyclesFM) window.CyclesFM.setBpm(bpm);
          const el = $("st-bpm");
          el.hidden = false;
          el.textContent = bpm.toFixed(1) + " BPM";
        }
      }
    } else if (st === 0xfa) {
      clock.running = true; clock.ticks = -1; clock.step = 0; clock.times = []; sync.stepT = -1; sync.lastTick = -1;
      if (window.CyclesScan) window.CyclesScan.start();
      clock.synced = true; clock.stopped = false; // o play chegou: os tempos (semínimas) estão no lugar certo
      if (p2ears) p2ears.brain.newPlay(); // Projeto 2 reaprende onde o kick cai a cada play
      p2sess.ok = {}; p2sess.auto = {};   // e confere de novo qual trilha é o kick e a caixa
      if (settings.clearOnPlay) clearCanvas();
      if (window.CyclesFM) window.CyclesFM.transport("start");
      log("▶ play");
    } else if (st === 0xfb) {
      clock.running = true; clock.stopped = false; if (window.CyclesFM) window.CyclesFM.transport("continue"); if (window.CyclesScan) window.CyclesScan.cont(); log("▶ continue");
    } else if (st === 0xfc) {
      clock.running = false; clock.stopped = true; if (window.CyclesFM) window.CyclesFM.transport("stop"); if (window.CyclesScan) window.CyclesScan.stop(); log("■ stop");
    }
  }

  function log(line) {
    monitorLines.unshift(line);
    if (monitorLines.length > 40) monitorLines.pop();
    if (!$("sheet").hidden) $("monitor").textContent = monitorLines.join("\n");
  }

  // ---------- demo (sem aparelho) ----------
  const demo = { on: false, next: 0, step: 0 };
  const SCALE = [0, 3, 5, 7, 10, 12];
  function toggleDemo() { demo.on ? stopDemo() : startDemo(); }
  function startDemo() {
    demo.on = true; demo.next = now(); demo.step = 0;
    $("btn-demo").classList.add("on");
    const el = $("st-bpm"); el.hidden = false; el.textContent = "Demo · 120 BPM";
  }
  function stopDemo() {
    demo.on = false;
    $("btn-demo").classList.remove("on");
    if (!clock.bpm) $("st-bpm").hidden = true;
  }
  function tickDemo(t) {
    if (!demo.on) return;
    while (t >= demo.next) {
      const s = demo.step % 16, bar = Math.floor(demo.step / 16);
      const ph = demo.step / 64;
      // knobs "se mexendo" para mostrar a variação
      tracks[4].decay = 40 + 60 * (0.5 + 0.5 * Math.sin(ph * 2));
      tracks[4].color = 64 + 60 * Math.sin(ph * 3);
      tracks[2].shape = 64 + 60 * Math.sin(ph * 1.3);
      tracks[1].pan = 64 + 50 * Math.sin(ph * 4);
      tracks[3].pan = 64 - 50 * Math.sin(ph * 2.5);
      tracks[5].delay = 50 + 50 * Math.sin(ph);
      const was = clock.step; clock.step = demo.step;
      const run = clock.running; clock.running = true;
      if (s % 4 === 0 || (s === 14 && bar % 2)) spawn(0, 36, s % 4 === 0 ? 120 : 70);
      if (s === 4 || s === 12) spawn(1, 50, 110);
      if ((s === 7 || s === 15) && Math.random() < 0.5) spawn(1, 50, 35 + Math.random() * 20 | 0);
      if (s % 2 === 0) spawn(2, 84, 45 + (Math.random() * 45) | 0);
      if (Math.random() < 0.22) spawn(3, 62 + (Math.random() * 12 | 0), 60 + (Math.random() * 40) | 0);
      if (s === 2 || s === 10 || (s === 6 && bar % 2)) spawn(4, 48 + SCALE[(Math.random() * 6) | 0] + 12 * (bar % 2), 80 + (Math.random() * 35) | 0);
      if (s === 0 && bar % 2 === 0) spawn(5, 55 + SCALE[bar % 6], 95);
      clock.step = was; clock.running = run;
      demo.step++;
      if (demo.step % 128 === 0) nextRef();
      demo.next += 0.125;
    }
  }

  // ---------- pads ----------
  function renderPads() {
    const box = $("pads");
    if (!box.children.length) {
      box.innerHTML = tracks.slice(0, 6).map((_, i) =>
        `<button class="pad" type="button" data-i="${i}" style="--c:var(${TRACK_COLORS[i]})"><b></b><small></small><i class="lvl"></i></button>`).join("");
      box.querySelectorAll(".pad").forEach((el) => {
        el.addEventListener("pointerdown", (ev) => {
          ev.preventDefault();
          const i = +el.dataset.i;
          spawn(i, tracks[i].lastNote || 60, 90 + ((Math.random() * 30) | 0), "pad");
        });
      });
    }
    [...box.children].forEach((el, i) => {
      const tr = tracks[i];
      el.querySelector("b").textContent = `T${i + 1} ${MACHINES[tr.machine]}`;
      el.querySelector("small").textContent = tr.lastVel ? `vel ${tr.lastVel} · ${noteName(tr.lastNote)}` : `canal ${settings.channels[i]}`;
    });
  }
  function flashPad(i, vel) {
    const el = $("pads").children[i];
    if (!el) return;
    el.style.setProperty("--flash", (0.15 + 0.45 * n01(vel)).toFixed(2));
    el.querySelector("small").textContent = `vel ${vel} · ${noteName(tracks[i].lastNote)}`;
    clearTimeout(el._t);
    el._t = setTimeout(() => el.style.setProperty("--flash", 0), 70);
  }
  let padTick = 0;
  function updatePads(dom) {
    if (++padTick % 4) return;
    [...$("pads").children].forEach((el, i) => {
      el.style.setProperty("--lvl", Math.round(clamp(tracks[i].energy, 0, 1) * 100) + "%");
      el.classList.toggle("dom", !!dom && dom.tr === i);
    });
  }

  // ---------- ajustes (painel) ----------
  const labelOf = (k) => (PARAMS.find((p) => p[0] === k) || [k, k])[1];
  const P2_NAMES = { kick: "KICK (anda)", bass: "BAIXO (escada sobe)", hat: "HI-HAT (só chuva)", snare: "CAIXA (boneco cresce)", chord: "CHORD (cor do fundo)" };
  function renderP2Roles() {
    const el = $("p2-roles");
    if (!el) return;
    el.innerHTML = Object.keys(P2_NAMES).map((k) =>
      `<label class="row">${P2_NAMES[k]}
        <select class="sel" data-role="${k}">${[-1, 0, 1, 2, 3, 4, 5].map((i) =>
          `<option value="${i}"${settings.p2roles[k] === i ? " selected" : ""}>${i < 0 ? "nenhuma" : "T" + (i + 1)}</option>`).join("")}</select>
      </label>`).join("") + `
      <label class="row"><span>Achar o kick (4 tempos) e a caixa (2 e 4) pelo ritmo do MIDI</span>
        <input type="checkbox" id="chk-p2auto"${settings.p2auto !== false ? " checked" : ""} /></label>`;
    el.querySelectorAll("select").forEach((sel) => sel.addEventListener("change", () => setP2Role(sel.dataset.role, parseInt(sel.value, 10))));
    const au = $("chk-p2auto");
    if (au) au.addEventListener("change", () => { settings.p2auto = au.checked; save(); });
  }
  function setP2Role(k, v) {
    if (!(k in settings.p2roles)) return;
    for (const o of Object.keys(settings.p2roles)) if (o !== k && settings.p2roles[o] === v && v >= 0) settings.p2roles[o] = -1; // uma trilha, um papel
    settings.p2roles[k] = v;
    fmSyncing = true; try { fmSyncFromRoles(); } finally { fmSyncing = false; }
    save(); renderP2Roles();
  }
  // o Projeto 2 lê daqui: papel de cada trilha e quais trilhas estão mandando notas MIDI agora
  window.CyclesP2 = {
    roles: () => ({ ...p2Roles().roles }),  // valendo agora (com o ajuste automático pelo ritmo)
    auto: () => ({ ...p2Roles().auto }),
    chosen: () => ({ ...settings.p2roles }), // como está no ⚙
    setRole: setP2Role,
    live: () => lastTrNote.map((t, i) => trackLive(i)),
    audioOn: () => !!audio.on,
  };
  function renderChanGrid() {
    $("chan-grid").innerHTML = tracks.slice(0, 6).map((_, i) =>
      `<label>T${i + 1}<input type="number" min="1" max="16" value="${settings.channels[i]}" data-i="${i}" /></label>`).join("");
    $("chan-grid").querySelectorAll("input").forEach((inp) =>
      inp.addEventListener("change", () => {
        settings.channels[+inp.dataset.i] = clamp(parseInt(inp.value, 10) || 1, 1, 16);
        inp.value = settings.channels[+inp.dataset.i];
        save(); renderPads();
      }));
  }
  function renderCcGrid() {
    $("cc-grid").innerHTML = PARAMS.map(([k, label, what]) =>
      `<span>${label}<small>${what}</small></span>
       <input type="number" min="0" max="127" value="${settings.cc[k]}" data-k="${k}" aria-label="CC de ${label}" />
       <button class="btn small${learning === k ? " learning" : ""}" type="button" data-learn="${k}">${learning === k ? "Mexa o knob…" : "Aprender"}</button>`).join("");
    $("cc-grid").querySelectorAll("input").forEach((inp) =>
      inp.addEventListener("change", () => {
        settings.cc[inp.dataset.k] = clamp(parseInt(inp.value, 10) || 0, 0, 127);
        save();
      }));
    $("cc-grid").querySelectorAll("[data-learn]").forEach((b) =>
      b.addEventListener("click", () => {
        learning = learning === b.dataset.learn ? null : b.dataset.learn;
        if (learning && !midi) connectMidi();
        renderCcGrid();
      }));
  }
  function openSheet() {
    renderPorts();
    renderChanGrid(); renderCcGrid(); renderP2Roles();
    $("chk-clear-play").checked = settings.clearOnPlay;
    $("chk-onset").checked = settings.onset;
    $("monitor").textContent = monitorLines.length ? monitorLines.join("\n") : "Nada recebido ainda.";
    $("sheet").hidden = false;
    if (window.CyclesScan) window.CyclesScan.ui();
    renderSync(); clearInterval(sync.iv); sync.iv = setInterval(() => { if ($("sheet").hidden) clearInterval(sync.iv); else { renderSync(); if (window.CyclesScan) window.CyclesScan.refresh(); } }, 100);
  }
  function closeSheet() { $("sheet").hidden = true; learning = null; }

  // ---------- interface ----------
  function setPill(id, text, cls) {
    const el = $(id);
    el.textContent = text;
    el.className = "pill" + (cls ? " " + cls : "");
  }
  let toastT = 0;
  function toast(msg) {
    if (show) return hint(msg);
    const el = $("toast");
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastT);
    toastT = setTimeout(() => (el.hidden = true), 3800);
  }
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  function setMode(m) {
    settings.mode = m; save();
    document.querySelectorAll("#seg-mode button").forEach((b) => b.classList.toggle("on", b.dataset.v === m));
  }

  // ---------- gravar o vídeo ----------
  // O que está no palco (a sessão aberta; nas travessias, os dois mundos com a janela e a moldura) é copiado
  // a cada quadro num canvas de gravação; o som vem da entrada de Áudio (o Cycles na entrada de linha, em
  // estéreo) ou da Música de teste. Sempre na melhor qualidade: 4K (3840 no lado maior), 60 quadros/s,
  // ~50 Mbit/s — enquanto grava, as cenas desenham na resolução do vídeo (window.CV_REC), não só na da tela.
  // Ao parar, o arquivo vai pros Downloads (MP4 H.264 se o navegador gravar MP4; senão WebM).
  const rec = { mr: null, starting: false, t0: 0, raf: 0, cv: null, g: null, ext: "webm", dest: null, mic: null, lastUI: 0, audio: "", mimes: [], err: "" };
  const REC_LONG = 3840, REC_SHORT = 2160, REC_FPS = 60;
  const MIMES = [
    "video/mp4;codecs=avc1.640034,mp4a.40.2",   // H.264 High, nível 5.2 (4K a 60 quadros)
    "video/mp4;codecs=avc1.4d0034,mp4a.40.2",
    "video/mp4;codecs=avc1.640033,mp4a.40.2",
    "video/mp4;codecs=avc1.640028,mp4a.40.2",
    "video/mp4;codecs=avc1,mp4a.40.2",
    "video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm",
  ];
  // MP4 só com H.264 (abre em qualquer lugar, inclusive no QuickTime); senão WebM
  const recMimes = () => (window.MediaRecorder ? MIMES.filter((m) => MediaRecorder.isTypeSupported(m)) : []);
  // um recorte de CSS (clip-path) virando caminho de canvas: circle(), polygon(), path(evenodd, '…')
  function clipOf(css) {
    if (!css || css === "none") return null;
    let m = css.match(/circle\(\s*([\d.]+)px\s+at\s+([-\d.]+)px\s+([-\d.]+)px\s*\)/);
    if (m) { const p = new Path2D(); p.arc(+m[2], +m[3], +m[1], 0, Math.PI * 2); return { p, rule: "nonzero" }; }
    m = css.match(/^polygon\((.*)\)$/);
    if (m) { const p = new Path2D(); m[1].split(",").forEach((pt, i) => { const [x, y] = pt.trim().split(/\s+/).map(parseFloat); if (i) p.lineTo(x, y); else p.moveTo(x, y); }); p.closePath(); return { p, rule: "nonzero" }; }
    m = css.match(/^path\(\s*(?:(evenodd|nonzero)\s*,)?\s*["'](.*)["']\s*\)$/);
    if (m) return { p: new Path2D(m[2]), rule: m[1] || "nonzero" };
    return null;
  }
  // a imagem do palco (sem a borda do gabinete), em px de tela
  function stageBox() {
    const sr = stage.getBoundingClientRect(), cs = getComputedStyle(stage), px = (v) => parseFloat(v) || 0;
    const bl = px(cs.borderLeftWidth), bt = px(cs.borderTopWidth);
    return { x: sr.left + bl, y: sr.top + bt, w: Math.max(1, sr.width - bl - px(cs.borderRightWidth)), h: Math.max(1, sr.height - bt - px(cs.borderBottomWidth)) };
  }
  const even = (x) => Math.max(2, Math.round(x / 2) * 2);
  // tamanho do vídeo: nos formatos fixos, 3840×2160 ou 2160×3840; na tela inteira, o formato da tela com o lado maior em 3840
  function recSize(b) {
    const f = FORMATS[fmtOf()];
    if (f.r) return { w: f.out[0], h: f.out[1] };
    const k = Math.min(REC_LONG / Math.max(b.w, b.h), REC_SHORT / Math.min(b.w, b.h));
    return { w: even(b.w * k), h: even(b.h * k) };
  }
  // as cenas desenham na resolução do vídeo enquanto grava (bauhaus-scenes, microcosmos, orbital leem isto)
  function recRes(on) {
    const prev = window.CV_REC;
    if (on && rec.cv) {
      const b = stageBox(), k = Math.min(rec.cv.width / b.w, rec.cv.height / b.h);
      window.CV_REC = { dpr: k, px: rec.cv.width * rec.cv.height * 1.02 };
      if (prev && Math.abs(prev.dpr - k) < 0.005) return;
    } else { if (!prev) return; window.CV_REC = null; }
    window.dispatchEvent(new Event("cv-rec"));
  }
  function recFrame() {
    if (!rec.mr) return;
    rec.raf = requestAnimationFrame(recFrame);   // (depois da cena desenhar este quadro)
    const g = rec.g, b = stageBox(), W = rec.cv.width, H = rec.cv.height;
    // o palco cabe inteiro no vídeo (se a tela mudar de formato no meio, sobra tarja preta em vez de esticar)
    const k = Math.min(W / b.w, H / b.h), ox = (W - b.w * k) / 2, oy = (H - b.h * k) / 2;
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = "#000"; g.fillRect(0, 0, W, H);
    const layers = [];
    [...stage.children].forEach((el, i) => {
      if (el.hidden || !(el.tagName === "CANVAS" || el.classList.contains("morph-ring"))) return;
      const cs = getComputedStyle(el); if (cs.display === "none" || cs.visibility === "hidden") return;
      layers.push({ el, cs, i, z: parseInt(el.style.zIndex || cs.zIndex, 10) || 0 });
    });
    layers.sort((a, c) => a.z - c.z || a.i - c.i);
    for (const { el, cs } of layers) {
      const r = el.getBoundingClientRect(); if (r.width < 1 || r.height < 1) continue;
      g.setTransform(k, 0, 0, k, ox + (r.left - b.x) * k, oy + (r.top - b.y) * k);
      const clip = clipOf(el.style.clipPath || cs.clipPath);
      g.save(); if (clip) g.clip(clip.p, clip.rule); g.globalAlpha = parseFloat(cs.opacity) || 1;
      if (el.tagName === "CANVAS") { if (el.width && el.height) g.drawImage(el, 0, 0, r.width, r.height); }
      else { g.fillStyle = cs.backgroundColor; g.fillRect(0, 0, r.width, r.height); }
      g.restore();
    }
    if (now() - rec.lastUI > 0.5) { rec.lastUI = now(); recUI(); }
  }
  const mmss = (s) => Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0");
  function recUI() {
    const b = $("btn-rec"); if (!b) return;
    b.classList.toggle("rec-on", !!rec.mr);
    b.textContent = rec.mr ? "■ Parar " + mmss(now() - rec.t0) : "● Gravar";
  }
  // o som da entrada de Áudio pra gravação: o mesmo aparelho, de novo, em estéreo e sem tratamento nenhum
  // (a análise continua no fluxo de sempre); se não der, usa o fluxo de sempre
  async function recMic() {
    const t0 = audio.stream && audio.stream.getAudioTracks()[0]; if (!t0) return null;
    try {
      const id = t0.getSettings ? t0.getSettings().deviceId : "";
      return await navigator.mediaDevices.getUserMedia({ audio: {
        ...(id ? { deviceId: { exact: id } } : {}), channelCount: { ideal: 2 }, sampleRate: { ideal: 48000 },
        echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    } catch (e) { return null; }
  }
  async function recStart() {
    if (rec.mr || rec.starting) return;
    if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream) { toast("Este navegador não grava vídeo. Use o Chrome ou o Edge."); return; }
    rec.starting = true;
    try {
      rec.mic = audio.stream ? await recMic() : null;
      rec.mimes = recMimes(); rec.err = "";
      if (!recOpen()) { recClose(); toast("Não deu pra começar a gravar" + (rec.err ? ": " + rec.err : ".")); return; }
    } finally { rec.starting = false; }
    const b = rec.mr.videoBitsPerSecond || rec.vbr;
    const msg = `● Gravando em ${rec.cv.width}×${rec.cv.height} (${FORMATS[fmtOf()].name}, ${REC_FPS} quadros/s, ${Math.round(b / 1e6)} Mbit/s) · `
      + `${rec.audio ? "com o som d" + rec.audio : "sem som — ligue o Áudio antes de gravar pra ter o som"} · G ou o botão pra parar`;
    if (show) hint("● Gravando (G para parar)", 1500); else toast(msg);
    log(msg + ` · ${rec.ext.toUpperCase()} · ${rec.mime || "padrão do navegador"}`);
  }
  // abre o gravador com o 1º formato da lista que funcionar (se o codificador recusar logo no começo, tenta o próximo)
  function recOpen() {
    const sz = recSize(stageBox());
    rec.cv = document.createElement("canvas"); rec.cv.width = sz.w; rec.cv.height = sz.h;
    rec.g = rec.cv.getContext("2d", { alpha: false });
    recRes(true);
    rec.vbr = Math.round(Math.min(50e6, Math.max(16e6, sz.w * sz.h * REC_FPS * 0.1)));
    while (true) {
      const mime = rec.mimes.shift() || "";
      const tracks = [...rec.cv.captureStream(REC_FPS).getVideoTracks()];
      rec.audio = "";
      if (rec.mic || audio.stream) {
        const t = (rec.mic || audio.stream).getAudioTracks();
        tracks.push(...t);
        const ch = t[0] && t[0].getSettings ? t[0].getSettings().channelCount : 0;
        rec.audio = "a entrada de áudio" + (ch === 2 ? " (estéreo)" : ch === 1 ? " (mono)" : "");
      } else if (music.src && music.el && !music.el.paused && audio.ctx) {
        if (!rec.dest) { rec.dest = audio.ctx.createMediaStreamDestination(); music.src.connect(rec.dest); }
        tracks.push(...rec.dest.stream.getAudioTracks()); rec.audio = "a música";
      }
      let mr = null;
      try { mr = new MediaRecorder(new MediaStream(tracks), { mimeType: mime || undefined, videoBitsPerSecond: rec.vbr, audioBitsPerSecond: 320e3 }); mr.start(1000); }
      catch (e) { rec.err = e.message || String(e); tracks[0].stop(); if (mime && rec.mimes.length) continue; return false; }
      rec.mime = mime; rec.ext = mime.includes("mp4") ? "mp4" : "webm";
      const chunks = [], t0 = now(), ext = rec.ext, tag = { tela: "", h: "-horizontal", v: "-vertical" }[fmtOf()];
      mr.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
      mr.onerror = (e) => {
        if (rec.mr !== mr) return;                 // erro de um gravador que já saiu: não mexe no atual
        const why = (e && e.error && (e.error.message || e.error.name)) || "erro do codificador";
        // recusou logo de cara (sem nada gravado): tenta o próximo formato
        if (!chunks.length && now() - t0 < 4 && rec.mimes.length) {
          mr.onstop = null; try { mr.stop(); } catch (er) { /* já parou */ }
          mr.stream.getVideoTracks().forEach((t) => t.stop());
          log(`gravação: ${mime} não rolou (${why}) — tentando ${rec.mimes[0]}`);
          rec.mr = null; cancelAnimationFrame(rec.raf);
          if (recOpen()) return;
          recClose(); recUI(); toast("Não deu pra gravar: " + why); return;
        }
        log("gravação: " + why); toast("A gravação parou: " + why); recStop();
      };
      // ao terminar: solta a imagem gravada (o som da entrada continua, a análise usa) e salva
      mr.onstop = () => { mr.stream.getVideoTracks().forEach((t) => t.stop()); recSave(chunks, ext, tag); };
      rec.mr = mr; rec.t0 = rec.t0 && now() - rec.t0 < 5 ? rec.t0 : now(); rec.lastUI = 0;
      recFrame(); recUI();
      return true;
    }
  }
  function recClose() {
    recRes(false);
    if (rec.dest && music.src) { try { music.src.disconnect(rec.dest); } catch (e) { /* já desligou */ } }
    rec.dest = null;
    if (rec.mic) { rec.mic.getTracks().forEach((t) => t.stop()); rec.mic = null; }
  }
  function recStop() {
    if (!rec.mr) return;
    const mr = rec.mr; rec.mr = null; rec.t0 = 0; cancelAnimationFrame(rec.raf);
    try { mr.stop(); } catch (e) { /* já parou */ }
    recClose(); recUI();
  }
  function recSave(chunks, ext, tag) {
    const type = (chunks[0] && chunks[0].type) || (ext === "mp4" ? "video/mp4" : "video/webm");
    const blob = new Blob(chunks, { type }); chunks.length = 0;
    if (!blob.size) { toast("A gravação saiu vazia — tente de novo."); return; }
    const d = new Date(), p2 = (x) => String(x).padStart(2, "0");
    const name = `cycles-visual-${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}-${p2(d.getHours())}h${p2(d.getMinutes())}${tag}.${ext}`;
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 60000);
    const msg = `Vídeo salvo nos Downloads: ${name} (${Math.max(1, Math.round(blob.size / 1e6))} MB)`;
    if (show) hint("✓ Vídeo salvo", 1500); else toast(msg);
    log(msg);
  }
  const toggleRec = () => (rec.mr ? recStop() : recStart());
  window.CyclesRec = { start: recStart, stop: recStop, toggle: toggleRec, recording: () => !!rec.mr, size: () => (rec.cv ? [rec.cv.width, rec.cv.height] : null), mime: () => rec.mime || "" };

  // ---------- formato: a tela inteira, horizontal 16:9 ou vertical 9:16 ----------
  // Nos formatos fixos o palco vira um quadro 16:9 exato no meio da tela (a imagem normal, sem cortar nada).
  // No 16:9 o vídeo sai 3840×2160; no 9:16 sai em pé, 2160×3840, com essa mesma imagem inteira no meio e
  // faixas pretas em cima e embaixo (pra encaixar num vídeo vertical). Tecla V ou o botão: Tela → 16:9 → 9:16.
  const FORMATS = {
    tela: { r: 0, name: "tela inteira", label: "▭ Tela" },
    h: { r: 16 / 9, out: [3840, 2160], name: "horizontal 16:9", label: "▭ 16:9",
      say: "o quadro na tela é o que grava (3840×2160)" },
    v: { r: 16 / 9, out: [2160, 3840], name: "vertical 9:16", label: "▯ 9:16",
      say: "o vídeo sai em pé (2160×3840) com a imagem inteira do quadro no meio, faixas pretas em cima e embaixo" },
  };
  const fmtOf = () => (FORMATS[settings.format] ? settings.format : "tela");
  function fitFormat() {
    const f = FORMATS[fmtOf()];
    document.body.classList.toggle("fmt-on", !!f.r);
    if (!f.r) { if (stage.style.width || stage.style.maxHeight) { stage.style.width = ""; stage.style.maxHeight = ""; } return; }
    // mede o espaço livre (sem o quadro) e encaixa o maior retângulo do formato (o ResizeObserver só vê o final)
    const ow = stage.style.width, oh = stage.style.maxHeight;
    stage.style.width = ""; stage.style.maxHeight = "";
    const cs = getComputedStyle(stage), px = (v) => parseFloat(v) || 0, r = stage.getBoundingClientRect();
    const bx = px(cs.borderLeftWidth) + px(cs.borderRightWidth), by = px(cs.borderTopWidth) + px(cs.borderBottomWidth);
    const aw = stage.parentElement.clientWidth - px(cs.marginLeft) - px(cs.marginRight) - bx, ah = r.height - by;
    let w = Math.floor(Math.min(aw, ah * f.r)), h = Math.round(w / f.r);
    if (h > ah) { h = Math.floor(ah); w = Math.round(h * f.r); }
    const W = Math.max(2, w) + bx + "px", H = Math.max(2, h) + by + "px";
    stage.style.width = ow; stage.style.maxHeight = oh;
    if (ow !== W) stage.style.width = W;
    if (oh !== H) stage.style.maxHeight = H;
  }
  function fmtUI() {
    const b = $("btn-fmt"); if (!b) return;
    const k = fmtOf(); b.textContent = FORMATS[k].label; b.classList.toggle("on", k !== "tela");
  }
  function setFormat(k, say = true) {
    if (rec.mr || rec.starting) { hintOrToast("Pare a gravação antes de trocar o formato"); return; }
    settings.format = FORMATS[k] ? k : "tela"; save();
    fitFormat(); fmtUI();
    if (say) { const f = FORMATS[fmtOf()]; hintOrToast("Formato: " + f.name + (f.say ? " — " + f.say : "")); }
  }
  const nextFormat = () => setFormat({ tela: "h", h: "v", v: "tela" }[fmtOf()]);
  window.CyclesFormato = { set: setFormat, next: nextFormat, get: fmtOf, fit: fitFormat };

  // ---------- modo palco ----------
  let wakeLock = null, hintT = 0, idleT = 0;
  const SHORTCUTS = "F tela cheia (Esc sai) · G gravar vídeo · V formato (tela · 16:9 · 9:16) · X próximo ato · R próxima obra · N nova arte aleatória · M modo · 1–6 trilhas\nC limpar · S salvar imagem · D demo · A áudio · Espaço música · ? atalhos";

  function enterShow() {
    if (show) return;
    show = true;
    closeSheet();
    document.body.classList.add("show");
    const el = document.documentElement;
    if (el.requestFullscreen && !document.fullscreenElement) el.requestFullscreen({ navigationUI: "hide" }).catch(() => {});
    else if (el.webkitRequestFullscreen) try { el.webkitRequestFullscreen(); } catch { /* iPad antigo */ }
    if (navigator.wakeLock) navigator.wakeLock.request("screen").then((l) => (wakeLock = l)).catch(() => {});
    const canFS = !!(el.requestFullscreen || el.webkitRequestFullscreen);
    if (!canFS && !navigator.standalone && !matchMedia("(display-mode: standalone)").matches && !store.get("dica-ios")) {
      store.set("dica-ios", 1);
      hint("Tela cheia · toque duas vezes pra sair\nNo iPhone, pra sumir com as barras do Safari: Compartilhar → Adicionar à Tela de Início, e abra pelo ícone.", 7000);
    } else hint("Tela cheia · toque duas vezes (ou Esc) pra sair · ? atalhos");
    poke();
  }
  function leaveShow() {
    if (!show) return;
    show = false;
    document.body.classList.remove("show", "idle");
    $("stage-hint").hidden = true;
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    if (wakeLock) { wakeLock.release().catch(() => {}); wakeLock = null; }
  }
  // aviso discreto no canto — só aparece quando você aperta algo
  function hint(msg, ms = 1800) {
    const el = $("stage-hint");
    el.textContent = msg;
    el.hidden = false;
    el.classList.remove("fade");
    clearTimeout(hintT);
    hintT = setTimeout(() => el.classList.add("fade"), ms);
  }
  // esconde o cursor quando o mouse para
  function poke() {
    document.body.classList.remove("idle");
    clearTimeout(idleT);
    if (show) idleT = setTimeout(() => document.body.classList.add("idle"), 1200);
  }
  function cycle(list, cur) { return list[(list.indexOf(cur) + 1) % list.length]; }
  const MODE_NAMES = { vivo: "Ao vivo", rastro: "Rastro", pintura: "Pintura" };

  function bind() {
    $("btn-show").addEventListener("click", enterShow);
    document.addEventListener("fullscreenchange", () => { if (!document.fullscreenElement && show) leaveShow(); });
    document.addEventListener("pointermove", poke);
    stage.addEventListener("dblclick", () => (show ? leaveShow() : enterShow()));
    // segurar o dedo na tela também sai da tela cheia (no celular não tem Esc)
    let pressT = 0;
    stage.addEventListener("pointerdown", () => { clearTimeout(pressT); if (show) pressT = setTimeout(leaveShow, 900); });
    ["pointerup", "pointercancel", "pointermove"].forEach((ev) => stage.addEventListener(ev, (e) => {
      if (ev !== "pointermove" || Math.abs(e.movementX) + Math.abs(e.movementY) > 6) clearTimeout(pressT);
    }));
    document.addEventListener("webkitfullscreenchange", () => { if (!document.webkitFullscreenElement && show) leaveShow(); });
    const syncEl = $("rng-sync"), syncLbl = $("sync-val");
    const showSync = () => (syncLbl.textContent = (settings.sync > 0 ? "+" : "") + settings.sync + " ms");
    syncEl.value = settings.sync; showSync();
    syncEl.addEventListener("input", () => { settings.sync = +syncEl.value; save(); showSync(); });
    $("sel-motion").value = settings.motion;
    $("sel-motion").addEventListener("change", (e) => { settings.motion = e.target.value; save(); });
    $("chk-panel").checked = settings.showPanel;
    $("chk-panel").addEventListener("change", (e) => { settings.showPanel = e.target.checked; save(); applyPanel(); });
    $("btn-midi").addEventListener("click", connectMidi);
    if ($("btn-sync-reset")) $("btn-sync-reset").addEventListener("click", () => { const iv = sync.iv; sync = syncNew(); sync.iv = iv; renderSync(); });
    $("btn-install").addEventListener("click", installApp);
    $("btn-audio").addEventListener("click", toggleAudio);
    $("btn-music").addEventListener("click", toggleMusic);
    const wake = () => { if (audio.ctx && audio.ctx.state !== "running") audio.ctx.resume().catch(() => {}); };
    document.addEventListener("pointerdown", wake, true);
    document.addEventListener("keydown", wake, true);
    $("btn-music-pick").addEventListener("click", pickMusic);
    $("inp-music").addEventListener("change", (e) => { if (e.target.files[0]) loadMusic(e.target.files[0]); e.target.value = ""; });
    $("btn-demo").addEventListener("click", toggleDemo);
    if ($("btn-rec")) $("btn-rec").addEventListener("click", toggleRec);
    if ($("btn-fmt")) $("btn-fmt").addEventListener("click", nextFormat);
    $("btn-settings").addEventListener("click", openSheet);
    $("sheet-close").addEventListener("click", closeSheet);
    $("sheet").addEventListener("click", (e) => { if (e.target.id === "sheet") closeSheet(); });
    $("btn-save").addEventListener("click", saveImage);
    $("sel-input").addEventListener("change", (e) => selectInput(e.target.value));
    $("chk-clear-play").addEventListener("change", (e) => { settings.clearOnPlay = e.target.checked; save(); });
    $("chk-onset").addEventListener("change", (e) => { settings.onset = e.target.checked; save(); });
    $("btn-cc-reset").addEventListener("click", () => { settings.cc = { ...DEFAULT_CC }; save(); renderCcGrid(); });
    document.querySelectorAll("#seg-mode button").forEach((b) => b.addEventListener("click", () => setMode(b.dataset.v)));
    $("sel-ref").addEventListener("change", (e) => chooseRefSet(e.target.value));
    $("sel-fid").value = settings.refFid;
    $("sel-fid").addEventListener("change", (e) => { settings.refFid = e.target.value; save(); });
    $("chk-pc-send").checked = settings.pcSend !== false;
    $("chk-pc-send").addEventListener("change", (e) => { settings.pcSend = e.target.checked; save(); });
    $("chk-pc-recv").checked = settings.pcRecv !== false;
    $("chk-pc-recv").addEventListener("change", (e) => { settings.pcRecv = e.target.checked; save(); });
    $("chk-pc-wait").checked = settings.pcWait !== false;
    $("chk-pc-wait").addEventListener("change", (e) => { settings.pcWait = e.target.checked; save(); });
    $("sel-pc-ch").value = String(settings.pcCh || 0);
    $("sel-pc-ch").addEventListener("change", (e) => { settings.pcCh = +e.target.value || 0; save(); });
    // as junções: [chave, sessão, 1º mundo, 2º mundo, pattern de fábrica do 2º]
    const box = $("pc-worlds");
    if (box) {
      const J = [["el", 1, "Escada", "Luzes", -1], ["pt", 7, "Portais", "Tear", 7], ["mp", 8, "Modulador", "Ponto e Linha", 9], ["tb", 9, "Triádico", "Blocos", 12]];
      box.innerHTML = J.map(([g, n, a, b, d]) => `<label class="row">Sessão ${n} · ${b}<select class="sel" id="sel-pc-b-${g}" aria-label="Pattern do ${b} na sessão ${n}">`
        + `<option value="-1">não troca (${a} e ${b} no ${patName(n - 1)})${d === -1 ? " (de fábrica)" : ""}</option>`
        + Array.from({ length: 32 }, (_, i) => i).filter((p) => p !== n - 1).map((p) => `<option value="${p}">${patName(p)}${p === d ? " (de fábrica)" : ""}</option>`).join("")
        + `</select></label>`).join("");
      for (const [g, , , , d] of J) {
        const sel = $("sel-pc-b-" + g);
        sel.value = String(Number.isInteger(settings.pcB[g]) ? settings.pcB[g] : d);
        sel.addEventListener("change", (e) => { const v = +e.target.value; settings.pcB[g] = Number.isInteger(v) ? v : d; save(); });
      }
    }
    renderPcStatus();
    $("chk-ref-auto").checked = settings.refAuto !== false;
    $("chk-ref-auto").addEventListener("change", (e) => { settings.refAuto = e.target.checked; save(); });
    $("btn-new-art").addEventListener("click", () => newArtRef(false));
    $("inp-ref").addEventListener("change", (e) => { if (e.target.files.length) addUserImages([...e.target.files]); e.target.value = ""; });
    document.addEventListener("keydown", (e) => {
      if (e.target.closest && e.target.closest("input,select,textarea")) return;
      if (e.key >= "1" && e.key <= "6") spawn(+e.key - 1, tracks[+e.key - 1].lastNote || 60, 100, "pad");
      const k = e.key.toLowerCase();
      // no Projeto 2 as teclas só da Sessão 1 (limpar, modo, arte, ato, referência) não mexem
      // escondido na Sessão 1 — o "C" do Projeto 2 reinicia a escada (projeto2.js)
      if (p2On() && "cmnxr".includes(k)) return;
      if (k === "c") { clearCanvas(); if (show) hint("Limpo", 900); }
      else if (k === "s") saveImage();
      else if (k === "f" || k === "enter") show ? leaveShow() : enterShow();
      else if (k === "g") toggleRec();                                   // gravar o vídeo (também em tela cheia)
      else if (k === "v") nextFormat();                                  // formato: tela → 16:9 → 9:16
      else if (k === "m") { setMode(cycle(["vivo", "rastro", "pintura"], settings.mode)); hint("Modo: " + MODE_NAMES[settings.mode], 1200); }
      else if (k === "d") { toggleDemo(); hint(demo.on ? "Demo ligado" : "Demo desligado", 1200); }
      else if (k === "a") toggleAudio();
      else if (k === " " || k === "spacebar") { e.preventDefault(); toggleMusic(); }
      else if (k === "n") newArtRef(false);
      else if (k === "x") nextAct(true);
      else if (k === "r") { if (refs.list.length) nextRef(false); else hint("Sem referência escolhida", 1200); }
      else if (k === "?" || k === "h") hint(SHORTCUTS, 5000);
      else if (k === "escape") { if (show) leaveShow(); else closeSheet(); }
    });
    new ResizeObserver(resize).observe(stage);
    // o quadro do formato se reencaixa quando a janela, o cabeçalho ou o rodapé mudam de tamanho
    const fro = new ResizeObserver(() => fitFormat());
    [document.body, document.querySelector(".bar"), document.querySelector(".dock")].forEach((el) => el && fro.observe(el));
    fitFormat(); fmtUI();
  }

  // ---------- versão pra computador: instalar como programa e funcionar sem internet ----------
  let installEvt = null;
  const installed = () => matchMedia("(display-mode: standalone)").matches || matchMedia("(display-mode: fullscreen)").matches || navigator.standalone;
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    installEvt = e;
    if (!installed()) $("btn-install").hidden = false;
  });
  window.addEventListener("appinstalled", () => {
    $("btn-install").hidden = true;
    toast("Instalado! Abra o Cycles Visual pelo menu Iniciar / Aplicativos / Dock.");
  });
  async function installApp() {
    if (!installEvt) {
      toast("Use o Chrome ou o Edge no computador: menu ⋮ → Instalar Cycles Visual.");
      return;
    }
    installEvt.prompt();
    const r = await installEvt.userChoice.catch(() => null);
    if (r && r.outcome === "accepted") $("btn-install").hidden = true;
    installEvt = null;
  }
  function offlineStatus(text, ok) {
    const el = $("offline-status");
    el.textContent = text;
    el.classList.toggle("ok", !!ok);
  }
  async function setupOffline() {
    if (!("serviceWorker" in navigator)) return offlineStatus("Este navegador não guarda o app pra usar sem internet.");
    try {
      // versões antigas registravam o ajudante pro site todo; agora é só pro Cycles
      for (const r of await navigator.serviceWorker.getRegistrations()) {
        const w = r.active || r.waiting || r.installing;
        if (w && /sw-cycles\.js/.test(w.scriptURL) && !/cycles\.html$/.test(r.scope)) await r.unregister();
      }
      const regNew = await navigator.serviceWorker.register("sw-cycles.js", { scope: "./cycles.html", updateViaCache: "none" });
      regNew.update().catch(() => {});
      // quando um ajudante novo assume, recarrega uma vez pra já mostrar a versão nova
      let reloaded = false;
      navigator.serviceWorker.addEventListener("controllerchange", () => { if (!reloaded && navigator.serviceWorker.controller) { reloaded = true; location.reload(); } });
      offlineStatus("Guardando o app neste aparelho…");
      const reg = await navigator.serviceWorker.ready;
      navigator.serviceWorker.addEventListener("message", (e) => {
        if (e.data && e.data.type === "status") {
          offlineStatus(e.data.files >= 40 ? `Pronto pra usar sem internet ✓ (${e.data.files} arquivos guardados)` : `Guardando… (${e.data.files} arquivos)`, e.data.files >= 40);
        }
      });
      const ask = () => (navigator.serviceWorker.controller || reg.active) && (navigator.serviceWorker.controller || reg.active).postMessage("status");
      ask(); setTimeout(ask, 4000); setTimeout(ask, 12000);
    } catch (e) {
      offlineStatus("Não deu pra guardar o app (" + (e.message || e) + ").");
    }
  }

  // ---------- início ----------
  bind();
  applyPanel();
  $("ver").textContent = "versão " + APP_VERSION;
  $("gl").hidden = true; // tela zerada: a cena 3D fica desligada
  loadManifest();
  resize();
  setMode(settings.mode);
  renderPads();
  // se o navegador já deu permissão antes, reconecta sozinho
  if (navigator.permissions && navigator.requestMIDIAccess) {
    navigator.permissions.query({ name: "midi" }).then((p) => { if (p.state === "granted") connectMidi(); }).catch(() => {});
  }
  setupOffline();
  // Projeto 2: diz se as notas MIDI estão chegando ou se o Cycles manda só o clock (MOUT desligado nas trilhas)
  setInterval(() => {
    const el = $("p2-midi");
    if (!el) return;
    const clockOn = clock.times.length > 0 && now() - clock.times[clock.times.length - 1] < 1;
    const notes = midiLive();
    const trs = lastTrNote.map((tt, i) => (now() - tt < 4 ? "T" + (i + 1) : "")).filter(Boolean).join(" ");
    const txt = notes ? "MIDI ✔ " + trs : clockOn ? "só clock · ligue MOUT nas trilhas" : "";
    if (el.textContent !== txt) { el.textContent = txt; el.hidden = !txt; el.classList.toggle("warn", !notes); }
  }, 500);
  requestAnimationFrame(frame);
})();
