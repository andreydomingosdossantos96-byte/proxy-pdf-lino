// Efeitos, narrador e batida. Tudo passa por dois destinos: a caixa de som e a gravação do lance.
let ctx, saida, gravacao, falas, vozAtual, musica;
let mudo = false;
export let narraAqui = true; // com dois celulares lado a lado, só um fala alto
export const definirNarrador = v => { narraAqui = v; };

export async function ligar() {
  ctx ||= window.AudioContext && new AudioContext();
  if (!ctx) return;
  ctx.resume();
  if (saida) return;
  saida = ctx.createGain(); saida.connect(ctx.destination); saida.gain.value = mudo ? 0 : 1;
  gravacao = ctx.createMediaStreamDestination?.();
  musica = ctx.createGain(); musica.gain.value = 0;
  try { falas = await ctx.decodeAudioData(await (await fetch(new URL('./lib/narrador.mp3', import.meta.url))).arrayBuffer()); } catch {}
}
function ligarEm(no, soNarrador = false) {
  if (gravacao) no.connect(gravacao);
  const local = ctx.createGain();
  no.connect(local).connect(saida);
  local.gain.value = !soNarrador || narraAqui ? 1 : 0;
  return local;
}
let localMusica;
export const trilha = () => gravacao?.stream.getAudioTracks()[0];
export function silenciar(v) { mudo = v; if (saida) saida.gain.value = v ? 0 : 1; }

export function som(de, ate, dur, tipo = 'sine', vol = 0.25, atraso = 0) {
  if (!saida) return;
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + atraso;
  o.type = tipo; o.frequency.setValueAtTime(de, t); o.frequency.exponentialRampToValueAtTime(ate, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g); ligarEm(g); o.start(t); o.stop(t + dur);
}
let chiado;
function ruido(t, dur, freq, vol, destino) {
  if (!chiado) { chiado = ctx.createBuffer(1, ctx.sampleRate / 2, ctx.sampleRate); const d = chiado.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = chiado; f.type = 'bandpass'; f.frequency.value = freq;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  s.connect(f).connect(g).connect(destino); s.start(t); s.stop(t + dur);
}
export const sons = {
  arremesso: () => som(220, 700, .18, 'triangle'),
  suprema: () => { som(90, 900, .5, 'sawtooth', .16); som(180, 1400, .5, 'triangle', .2); },
  pancada: () => { som(170, 45, .35, 'square', .3); if (saida) ruido(ctx.currentTime, .15, 900, .5, saida); },
  agarrou: () => { som(500, 900, .12); som(800, 1300, .18, 'sine', .25, .09); },
  perfeita: () => [660, 880, 1320].forEach((f, i) => som(f, f * 1.05, .16, 'triangle', .25, i * .07)),
  nada: () => som(300, 200, .12, 'triangle', .12),
  apito: () => som(1900, 2100, .3, 'square', .08),
  cheia: () => [440, 660, 880].forEach((f, i) => som(f, f, .12, 'square', .08, i * .08)),
  zoa: () => { som(700, 950, .09, 'square', .07); som(950, 700, .12, 'square', .07, .1); },
};

// ---------- narrador: um arquivo só, cada fala é um pedaço [início, fim] em segundos ----------
export const FALAS = {
  bora: [.12, 1.85], queimou: [2.68, 4.6], toma: [5.22, 7], agarrou: [7.47, 10.1], perfeita: [10.43, 12.85],
  raspou: [13.25, 15.8], liso: [16.35, 17.8], finta: [18.2, 20.6], suprema: [21.28, 23.2], jogando: [23.62, 25.47],
  fogo: [25.53, 27.65], subita: [28.2, 30.85], correria: [31.32, 33.7], sorteio: [34.02, 36.58],
  dobro: [36.67, 39.07], acabou: [39.15, 41.65], perdeu: [41.75, 44.15],
};
export function falar(id, atraso = 0) {
  if (!falas || !FALAS[id]) return;
  const [a, b] = FALAS[id], t = ctx.currentTime + atraso;
  try { vozAtual?.stop(t); } catch {}
  const s = ctx.createBufferSource(), g = ctx.createGain();
  s.buffer = falas; g.gain.value = 1.1;
  s.connect(g); ligarEm(g, true);
  s.start(t, a, b - a); vozAtual = s;
  // abaixa a batida enquanto fala
  if (tocando) { musica.gain.setTargetAtTime(.12, t, .04); musica.gain.setTargetAtTime(VOLUME, t + b - a, .15); }
}

// ---------- batida: acelera junto com o ritmo do round ----------
const VOLUME = .3;
const BUMBO = [0, 6, 8, 11], PALMA = [4, 12], TOM = [3, 6, 10, 13, 15];
let tocando, passo = 0, proximo = 0, bpm = 130;
export function batida(ligada, ritmo = 1) {
  bpm = 130 * Math.min(1.3, 1 + (ritmo - 1) * .45);
  if (!saida || !!tocando === ligada) return;
  if (!ligada) { clearInterval(tocando); tocando = null; musica.gain.setTargetAtTime(0, ctx.currentTime, .1); return; }
  if (!localMusica) { musica.disconnect(); localMusica = ligarEm(musica, true); }
  localMusica.gain.value = narraAqui ? 1 : 0;
  musica.gain.setTargetAtTime(VOLUME, ctx.currentTime, .2);
  passo = 0; proximo = ctx.currentTime + .05;
  tocando = setInterval(() => {
    if (proximo < ctx.currentTime - .5) proximo = ctx.currentTime; // voltou do segundo plano
    while (proximo < ctx.currentTime + .15) {
      const p = passo % 16, t = proximo;
      if (BUMBO.includes(p)) nota(150, 45, .16, 'sine', .9, t);
      if (PALMA.includes(p)) ruido(t, .13, 1700, .8, musica);
      if (TOM.includes(p)) nota(p % 2 ? 330 : 250, p % 2 ? 240 : 180, .09, 'triangle', .45, t);
      if (passo % 32 >= 16 && p % 4 === 2) nota([110, 110, 131, 98][p >> 2], [110, 110, 131, 98][p >> 2], .12, 'sawtooth', .22, t);
      proximo += 60 / bpm / 4; passo++;
    }
  }, 40);
}
function nota(de, ate, dur, tipo, vol, t) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = tipo; o.frequency.setValueAtTime(de, t); o.frequency.exponentialRampToValueAtTime(ate, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
  o.connect(g).connect(musica); o.start(t); o.stop(t + dur);
}
