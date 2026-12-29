// Câmera, giroscópio e a fila de detecção.
import { matriz, IDENTIDADE } from './regras.js';

export const video = document.getElementById('camera');
const agora = () => performance.now();

// ---- giroscópio ----
let giros = [];
export const temGiro = () => giros.length > 0;
export async function ligarGiro() {
  const D = window.DeviceOrientationEvent;
  if (!D) return;
  // No iPhone a permissão só pode ser pedida dentro de um toque.
  // Se for negada, só não chegam eventos e o jogo segue sem giro.
  try { await D.requestPermission?.(); } catch {}
  addEventListener('deviceorientation', e => {
    if (e.beta == null) return;
    giros.push({ t: agora(), m: matriz(e.alpha || 0, e.beta, e.gamma) });
    if (giros.length > 40) giros.shift();
  });
}
export function giroEm(t = agora()) {
  if (!giros.length) return IDENTIDADE;
  for (let i = giros.length - 1; i >= 0; i--) if (giros[i].t <= t) return giros[i].m;
  return giros[0].m;
}

// ---- câmera ----
export async function ligarCamera() {
  if (!navigator.mediaDevices?.getUserMedia) throw new Error('sem-camera');
  if (video.srcObject?.active) return;
  video.srcObject = await navigator.mediaDevices.getUserMedia({
    audio: false,
    video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } },
  });
  await video.play();
}

// ---- detecção ----
const ATRASO_CAMERA = 60; // a imagem mostrada é um pouco mais velha que o giro
let worker, local, ligado = false;
let tempos = [];
export const visao = { caixas: [], t: 0, giro: IDENTIDADE, ms: 0, tipo: 'cpu', erro: '' };

// Cada modelo fica no seu próprio worker: o MediaPipe não carrega duas vezes no mesmo.
function novoWorker() {
  const w = new Worker(new URL('./detector-worker.js', import.meta.url), { type: 'module' });
  let espera;
  const fim = (campo, v) => { const e = espera; espera = null; e?.[campo](v); };
  w.onmessage = ({ data }) => data.erro ? fim('falha', new Error(data.erro)) : fim('ok', data);
  w.onerror = e => fim('falha', new Error(e.message || 'worker'));
  return {
    pedir: (msg, transferir = []) => new Promise((ok, falha) => { espera = { ok, falha }; w.postMessage(msg, transferir); }),
    fechar: () => w.terminate(),
  };
}

export async function carregarDetector() {
  if (worker || local) return;
  const w = novoWorker();
  try {
    await w.pedir({ criar: 'cpu' });
    worker = w;
  } catch (e) {
    // Navegadores mais antigos não deixam rodar em segundo plano.
    console.warn('detector em segundo plano falhou:', e);
    w.fechar();
    const d = await import('./detector.js');
    const det = await d.criar('cpu');
    local = img => d.achar(det, img);
  }
}

const tela = document.createElement('canvas');
const ctx = tela.getContext('2d', { willReadFrequently: true });

async function umaVez() {
  const e = 320 / Math.max(video.videoWidth, video.videoHeight);
  tela.width = Math.round(video.videoWidth * e);
  tela.height = Math.round(video.videoHeight * e);
  ctx.drawImage(video, 0, 0, tela.width, tela.height);
  const t = agora(), giro = giroEm(t - ATRASO_CAMERA);
  let caixas;
  if (worker) {
    const img = await createImageBitmap(tela);
    ({ caixas } = await worker.pedir({ img }, [img]));
  } else caixas = local(tela);
  tempos.push(agora() - t);
  if (tempos.length > 15) tempos.shift();
  visao.ms = Math.round([...tempos].sort((a, b) => a - b)[tempos.length >> 1]);
  Object.assign(visao, { caixas, t, giro });
}

// Se o processador for lento, testa a placa de vídeo e fica com o mais rápido.
// O jogo segue no processador enquanto o outro modelo carrega.
let candidato;
function carregarPlaca() {
  const gpu = novoWorker();
  gpu.pedir({ criar: 'gpu' }).then(() => { candidato = gpu; })
    .catch(e => { console.warn('placa de vídeo não serviu:', e); gpu.fechar(); });
}
async function comparar() {
  const cpu = worker, gpu = candidato, antes = visao.ms;
  candidato = null;
  try {
    worker = gpu; visao.tipo = 'gpu';
    await umaVez();            // a primeira compila e não conta
    tempos = []; visao.ms = 0;
    // Para logo se for mais lenta, para não atrapalhar uma jogada.
    for (let i = 0; i < 8 && visao.ms < antes * 1.3; i++) await umaVez();
    if (visao.ms < antes) return cpu.fechar();
  } catch (e) { console.warn('placa de vídeo não serviu:', e); }
  gpu.fechar();
  worker = cpu; visao.tipo = 'cpu'; visao.ms = antes; tempos = [];
}

export async function rodarDeteccao() {
  if (ligado) return;
  ligado = true;
  let decidido = false, falhas = 0;
  for (;;) {
    if (video.readyState >= 2 && video.videoWidth && !document.hidden) {
      try {
        await umaVez();
        if (!decidido && tempos.length >= 15) { decidido = true; if (worker && visao.ms > 80) carregarPlaca(); }
        if (candidato) await comparar();
        falhas = 0; visao.erro = '';
      } catch (e) {
        if (++falhas > 5) visao.erro = String(e.message || e);
        await new Promise(r => setTimeout(r, 200));
      }
    }
    await new Promise(r => setTimeout(r, worker ? 5 : 40));
  }
}
